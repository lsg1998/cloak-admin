<template>
  <div class="main-box">
    <TreeFilter label="网站设置" title="网站设置管理" />
    <div class="table-box">
      <!-- 网站基本信息卡片 -->
      <el-card class="box-card" style="margin-bottom: 20px">
        <template #header>
          <div class="card-header">
            <span>网站基本信息</span>
            <el-button type="primary" @click="handleSave">保存设置</el-button>
          </div>
        </template>

        <el-form :model="websiteSettings" :rules="rules" ref="settingsFormRef" label-width="120px">
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="网站名称" prop="site_name">
                <el-input v-model="websiteSettings.site_name" placeholder="请输入网站名称" clearable />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="默认语言" prop="default_language">
                <el-select v-model="websiteSettings.default_language" placeholder="请选择默认语言" style="width: 100%">
                  <el-option label="简体中文" value="zh-CN" />
                  <el-option label="繁体中文" value="zh-TW" />
                  <el-option label="English" value="en-US" />
                  <el-option label="日本語" value="ja-JP" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="每页显示条数" prop="items_per_page">
                <el-input-number v-model="websiteSettings.items_per_page" :min="10" :max="100" :step="10" style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="上传文件大小" prop="upload_max_size">
                <el-input-number v-model="uploadMaxSizeMB" :min="1" :max="100" :step="1" style="width: 100%" />
                <span style="margin-left: 10px; color: #909399">MB</span>
              </el-form-item>
            </el-col>
          </el-row>

          <el-form-item label="网站Logo">
            <div class="logo-upload-container">
              <div class="logo-preview" v-if="websiteSettings.site_logo">
                <img :src="getLogoUrl(websiteSettings.site_logo)" alt="网站Logo" />
              </div>
              <div class="logo-placeholder" v-else>
                <el-icon><Picture /></el-icon>
                <span>暂无Logo</span>
              </div>
              <div class="logo-actions">
                <el-upload
                  ref="uploadRef"
                  :show-file-list="false"
                  :before-upload="beforeLogoUpload"
                  :http-request="handleLogoUpload"
                  accept="image/*"
                >
                  <el-button type="primary" :icon="Upload">上传Logo</el-button>
                </el-upload>
                <el-button v-if="websiteSettings.site_logo" type="danger" :icon="Delete" @click="handleRemoveLogo">
                  删除Logo
                </el-button>
              </div>
            </div>
          </el-form-item>
        </el-form>
      </el-card>

      <!-- 反爬虫 JS 门槛设置卡片 -->
      <el-card class="box-card" style="margin-bottom: 20px" v-loading="jsGateLoading">
        <template #header>
          <div class="card-header">
            <span>反爬虫 JS 校验门槛</span>
            <el-tag :type="jsGateSettings.enabled ? 'success' : 'info'" size="small">
              {{ jsGateSettings.enabled ? "已开启" : "已关闭（默认）" }}
            </el-tag>
          </div>
        </template>

        <el-form label-width="140px">
          <el-form-item label="进入前执行 JS 校验">
            <div class="js-gate-switch-row">
              <el-switch
                v-model="jsGateSettings.enabled"
                :loading="jsGateSaving"
                active-text="开启"
                inactive-text="关闭"
                @change="handleJsGateToggle"
              />
              <span class="js-gate-tip"> 默认关闭。切换后立即生效（存入数据库并刷新 Redis 缓存）。 </span>
            </div>
            <div class="js-gate-desc">
              <p v-if="!jsGateSettings.enabled">
                当前为 <strong>关闭</strong>：访客进入商品页不执行前置 JS（不走 <code>/api/js-gate/boot.js</code> 哈希题与
                <code>loading</code> 壳页），直接由服务端执行蜜罐判断。
              </p>
              <p v-else>
                当前为 <strong>开启</strong>：首次无 Cookie 访问商品页将先执行 JS 校验（PoW 难度
                {{ jsGateSettings.pow_bits_min }}–{{ jsGateSettings.pow_bits_max }} bit），通过后下发
                {{ Math.round(jsGateSettings.cookie_ttl / 60) }} 分钟通行 Cookie；单次调试可在链接后加
                <code>?skip_js_gate=1</code> 跳过。
              </p>
            </div>
          </el-form-item>
        </el-form>
      </el-card>

      <!-- Shopify CDN 图床加速卡片 -->
      <el-card class="box-card" style="margin-bottom: 20px" v-loading="shopifyCdnLoading">
        <template #header>
          <div class="card-header">
            <span>图片存储 · Shopify CDN 加速</span>
            <div style="display: flex; align-items: center; gap: 10px">
              <el-tag :type="shopifyCdn.ready ? 'success' : shopifyCdn.enabled ? 'warning' : 'info'" size="small">
                {{ shopifyCdn.ready ? "已生效（直传 Shopify CDN）" : "未开启（当前走阿里云 OSS）" }}
              </el-tag>
              <el-button size="small" :loading="shopifyCdnTesting" @click="handleTestShopifyCdn">测试连接</el-button>
              <el-button type="primary" size="small" :loading="shopifyCdnSaving" @click="handleSaveShopifyCdn">
                保存图床配置
              </el-button>
            </div>
          </div>
        </template>

        <el-form label-width="150px">
          <el-form-item label="优先上传到 Shopify">
            <div class="js-gate-switch-row">
              <el-switch v-model="shopifyCdn.enabled" active-text="开启" inactive-text="关闭" />
              <span class="js-gate-tip">
                开启后，商品图 / 分类页图 / 抓图转存自动直传 Shopify CDN，异常时自动回退阿里云 OSS。
              </span>
            </div>
          </el-form-item>

          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="Shopify 店铺域名">
                <el-input v-model="shopifyCdn.shop_domain" placeholder="例如：your-store.myshopify.com" clearable />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="Admin API Token">
                <el-input
                  v-model="shopifyCdn.access_token"
                  type="password"
                  show-password
                  :placeholder="
                    shopifyCdn.has_token
                      ? `已保存 (${shopifyCdn.token_masked})，留空则不修改`
                      : '请输入 shpat_ 开头的 Token（需 write_files 权限）'
                  "
                  clearable
                />
              </el-form-item>
            </el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="上传前自动转 WebP">
                <el-switch v-model="shopifyCdn.enable_webp" active-text="开启（推荐）" inactive-text="原图上传" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="API 版本">
                <el-input v-model="shopifyCdn.api_version" placeholder="默认 2025-01" style="width: 180px" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-alert
            v-if="shopifyCdnTestInfo"
            :type="shopifyCdnTestInfo.has_write_files ? 'success' : 'warning'"
            :closable="false"
            show-icon
            style="margin-top: 6px"
          >
            <template #title>
              店铺：{{ shopifyCdnTestInfo.shop_name }}（{{ shopifyCdnTestInfo.myshopify_domain }}）—
              {{
                shopifyCdnTestInfo.has_write_files
                  ? "已具备 write_files 上传权限，可直接开启使用"
                  : "缺少 write_files 权限，请到 Shopify Custom App 勾选后重试"
              }}
            </template>
          </el-alert>
        </el-form>
      </el-card>

      <!-- 操作按钮卡片 -->
      <el-card class="box-card">
        <template #header>
          <div class="card-header">
            <span>快捷操作</span>
          </div>
        </template>

        <div class="action-buttons">
          <el-button type="success" :icon="Refresh" @click="handleRefresh">刷新设置</el-button>
          <el-button type="warning" :icon="RefreshRight" @click="handleReset">重置为默认值</el-button>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup lang="ts" name="settingsManage">
import { ref, reactive, onMounted, computed } from "vue";
import { ElMessage, ElMessageBox, FormInstance, FormRules, UploadRequestOptions } from "element-plus";
import { Picture, Upload, Delete, Refresh, RefreshRight } from "@element-plus/icons-vue";
import TreeFilter from "@/components/TreeFilter/index.vue";
import {
  getWebsiteSettingsApi,
  updateWebsiteSettingsApi,
  resetWebsiteSettingsApi,
  uploadLogoApi,
  updateSettingApi,
  getJsGateSettingsApi,
  updateJsGateSettingsApi,
  getShopifyCdnSettingsApi,
  updateShopifyCdnSettingsApi,
  testShopifyCdnSettingsApi,
  type ShopifyCdnTestResult
} from "@/api/modules/settings";

// 表单引用
const settingsFormRef = ref<FormInstance>();

// 网站设置数据
const websiteSettings = reactive({
  site_name: "",
  site_logo: "",
  default_language: "zh-CN",
  items_per_page: 20,
  upload_max_size: 10485760
});

// JS 校验门槛设置
const jsGateLoading = ref(false);
const jsGateSaving = ref(false);
const jsGateSettings = reactive({
  enabled: false,
  default_enabled: false,
  source: "config" as "database" | "config",
  pow_bits_min: 3,
  pow_bits_max: 5,
  cookie_ttl: 1800
});

const getJsGateSettings = async () => {
  jsGateLoading.value = true;
  try {
    const { data } = await getJsGateSettingsApi();
    if (data) {
      jsGateSettings.enabled = Boolean(data.enabled);
      jsGateSettings.default_enabled = Boolean(data.default_enabled);
      jsGateSettings.source = data.source || "config";
      jsGateSettings.pow_bits_min = Number(data.pow_bits_min ?? 3);
      jsGateSettings.pow_bits_max = Number(data.pow_bits_max ?? 5);
      jsGateSettings.cookie_ttl = Number(data.cookie_ttl ?? 1800);
    }
  } catch (error) {
    ElMessage.error("获取 JS 门槛设置失败");
  } finally {
    jsGateLoading.value = false;
  }
};

const handleJsGateToggle = async (val: string | number | boolean) => {
  const nextEnabled = Boolean(val);
  jsGateSaving.value = true;
  try {
    const { data } = await updateJsGateSettingsApi(nextEnabled);
    if (data) {
      jsGateSettings.enabled = Boolean(data.enabled);
      jsGateSettings.source = data.source || "database";
    }
    ElMessage.success(jsGateSettings.enabled ? "已开启进入前 JS 校验门槛" : "已关闭进入前 JS 校验门槛");
  } catch (error) {
    jsGateSettings.enabled = !nextEnabled;
    ElMessage.error("保存 JS 门槛设置失败");
  } finally {
    jsGateSaving.value = false;
  }
};

// Shopify CDN 图床设置
const shopifyCdnLoading = ref(false);
const shopifyCdnSaving = ref(false);
const shopifyCdnTesting = ref(false);
const shopifyCdnTestInfo = ref<ShopifyCdnTestResult | null>(null);
const shopifyCdn = reactive({
  enabled: false,
  shop_domain: "",
  access_token: "",
  api_version: "2025-01",
  enable_webp: true,
  webp_quality: 82,
  has_token: false,
  token_masked: "",
  ready: false
});

const getShopifyCdnSettings = async () => {
  shopifyCdnLoading.value = true;
  try {
    const { data } = await getShopifyCdnSettingsApi();
    if (data) {
      shopifyCdn.enabled = Boolean(data.enabled);
      shopifyCdn.shop_domain = data.shop_domain || "";
      shopifyCdn.api_version = data.api_version || "2025-01";
      shopifyCdn.enable_webp = data.enable_webp !== false;
      shopifyCdn.webp_quality = Number(data.webp_quality ?? 82);
      shopifyCdn.has_token = Boolean(data.has_token);
      shopifyCdn.token_masked = data.token_masked || "";
      shopifyCdn.ready = Boolean(data.ready);
      shopifyCdn.access_token = "";
    }
  } catch (error) {
    ElMessage.error("获取 Shopify CDN 设置失败");
  } finally {
    shopifyCdnLoading.value = false;
  }
};

const handleSaveShopifyCdn = async () => {
  shopifyCdnSaving.value = true;
  try {
    const { data } = await updateShopifyCdnSettingsApi({
      enabled: shopifyCdn.enabled,
      shop_domain: shopifyCdn.shop_domain.trim(),
      access_token: shopifyCdn.access_token.trim() || undefined,
      api_version: shopifyCdn.api_version.trim() || "2025-01",
      enable_webp: shopifyCdn.enable_webp,
      webp_quality: shopifyCdn.webp_quality
    });
    if (data) {
      shopifyCdn.enabled = Boolean(data.enabled);
      shopifyCdn.shop_domain = data.shop_domain || "";
      shopifyCdn.has_token = Boolean(data.has_token);
      shopifyCdn.token_masked = data.token_masked || "";
      shopifyCdn.ready = Boolean(data.ready);
      shopifyCdn.access_token = "";
    }
    ElMessage.success(shopifyCdn.ready ? "Shopify CDN 图床已保存并生效" : "Shopify CDN 设置已保存");
  } catch (error: any) {
    ElMessage.error(error?.msg || error?.message || "保存 Shopify CDN 设置失败");
  } finally {
    shopifyCdnSaving.value = false;
  }
};

const handleTestShopifyCdn = async () => {
  shopifyCdnTesting.value = true;
  shopifyCdnTestInfo.value = null;
  try {
    const { data } = await testShopifyCdnSettingsApi({
      shop_domain: shopifyCdn.shop_domain.trim() || undefined,
      access_token: shopifyCdn.access_token.trim() || undefined,
      api_version: shopifyCdn.api_version.trim() || undefined
    });
    if (data) {
      shopifyCdnTestInfo.value = data;
      if (data.has_write_files) {
        ElMessage.success(`连接成功：${data.shop_name}（已具备 write_files 权限）`);
      } else {
        ElMessage.warning(`连接成功，但 ${data.shop_name} 缺少 write_files 权限`);
      }
    }
  } catch (error: any) {
    ElMessage.error(error?.msg || error?.message || "测试 Shopify 连接失败");
  } finally {
    shopifyCdnTesting.value = false;
  }
};

// 计算属性：将字节转换为MB显示
const uploadMaxSizeMB = computed({
  get: () => Math.round(websiteSettings.upload_max_size / 1024 / 1024),
  set: (value: number) => {
    websiteSettings.upload_max_size = value * 1024 * 1024;
  }
});

// 表单验证规则
const rules: FormRules = {
  site_name: [
    { required: true, message: "请输入网站名称", trigger: "blur" },
    { min: 2, max: 50, message: "网站名称长度在 2 到 50 个字符", trigger: "blur" }
  ],
  default_language: [{ required: true, message: "请选择默认语言", trigger: "change" }],
  items_per_page: [
    { required: true, message: "请输入每页显示条数", trigger: "blur" },
    { type: "number", min: 10, max: 100, message: "每页显示条数在 10 到 100 之间", trigger: "blur" }
  ]
};

// 获取网站设置
const getWebsiteSettings = async () => {
  try {
    const { data } = await getWebsiteSettingsApi();

    // 更新设置数据
    if (data.site_name) {
      websiteSettings.site_name = data.site_name.value;
    }
    if (data.site_logo) {
      websiteSettings.site_logo = data.site_logo.value;
    }
    if (data.default_language) {
      websiteSettings.default_language = data.default_language.value;
    }
    if (data.items_per_page) {
      websiteSettings.items_per_page = parseInt(data.items_per_page.value);
    }
    if (data.upload_max_size) {
      websiteSettings.upload_max_size = parseInt(data.upload_max_size.value);
    }
  } catch (error) {
    ElMessage.error("获取网站设置失败");
  }
};

// 保存设置
const handleSave = async () => {
  if (!settingsFormRef.value) return;

  try {
    await settingsFormRef.value.validate();

    const updateData = {
      site_name: websiteSettings.site_name,
      default_language: websiteSettings.default_language,
      items_per_page: websiteSettings.items_per_page.toString(),
      upload_max_size: websiteSettings.upload_max_size.toString()
    };

    await updateWebsiteSettingsApi(updateData);
    ElMessage.success("网站设置保存成功");
  } catch (error) {
    ElMessage.error("保存网站设置失败");
  }
};

// 刷新设置
const handleRefresh = async () => {
  await Promise.all([getWebsiteSettings(), getJsGateSettings(), getShopifyCdnSettings()]);
  ElMessage.success("设置已刷新");
};

// 重置为默认值
const handleReset = async () => {
  try {
    await ElMessageBox.confirm("确定要重置所有网站设置为默认值吗？此操作不可撤销！", "重置确认", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning"
    });

    await resetWebsiteSettingsApi();
    await Promise.all([getWebsiteSettings(), getJsGateSettings()]);
    ElMessage.success("网站设置已重置为默认值");
  } catch (error) {
    if (error !== "cancel") {
      ElMessage.error("重置网站设置失败");
    }
  }
};

// Logo上传前验证
const beforeLogoUpload = (file: File) => {
  const isImage = file.type.startsWith("image/");
  const isLt2M = file.size / 1024 / 1024 < 2;

  if (!isImage) {
    ElMessage.error("只能上传图片文件!");
    return false;
  }
  if (!isLt2M) {
    ElMessage.error("上传图片大小不能超过 2MB!");
    return false;
  }
  return true;
};

// 处理Logo上传
const handleLogoUpload = async (options: UploadRequestOptions) => {
  try {
    const { data } = await uploadLogoApi(options.file as File);
    websiteSettings.site_logo = data.logo_url;
    ElMessage.success("Logo上传成功");
  } catch (error) {
    ElMessage.error("Logo上传失败");
  }
};

// 删除Logo
const handleRemoveLogo = async () => {
  try {
    await ElMessageBox.confirm("确定要删除当前Logo吗？", "删除确认", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning"
    });

    await updateSettingApi("site_logo", { value: "" });
    websiteSettings.site_logo = "";
    ElMessage.success("Logo删除成功");
  } catch (error) {
    if (error !== "cancel") {
      ElMessage.error("删除Logo失败");
    }
  }
};

// 获取Logo URL
const getLogoUrl = (logoPath: string) => {
  if (logoPath.startsWith("http")) {
    return logoPath;
  }
  return `${import.meta.env.VITE_API_URL}${logoPath}`;
};

// 页面初始化
onMounted(() => {
  getWebsiteSettings();
  getJsGateSettings();
  getShopifyCdnSettings();
});
</script>

<style scoped lang="scss">
.main-box {
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .logo-upload-container {
    display: flex;
    align-items: center;
    gap: 20px;

    .logo-preview {
      width: 100px;
      height: 100px;
      border: 1px solid #dcdfe6;
      border-radius: 6px;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;

      img {
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
      }
    }

    .logo-placeholder {
      width: 100px;
      height: 100px;
      border: 1px dashed #dcdfe6;
      border-radius: 6px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: #909399;
      font-size: 12px;

      .el-icon {
        font-size: 24px;
        margin-bottom: 5px;
      }
    }

    .logo-actions {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
  }

  .action-buttons {
    display: flex;
    gap: 15px;
  }

  .js-gate-switch-row {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }

  .js-gate-tip {
    font-size: 12px;
    color: #909399;
  }

  .js-gate-desc {
    width: 100%;
    margin-top: 8px;
    font-size: 13px;
    line-height: 1.6;
    color: #606266;

    p {
      margin: 0;
    }

    code {
      padding: 1px 5px;
      font-size: 12px;
      background-color: #f4f4f5;
      border-radius: 3px;
    }
  }
}
</style>
