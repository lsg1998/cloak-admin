<template>
  <div class="category-page-container">
    <!-- 搜索 -->
    <el-card class="search-card" shadow="never">
      <div class="toolbar">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索名称 / slug / 标题"
          clearable
          style="width: 260px"
          @keyup.enter="loadData"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-button type="primary" @click="loadData">
          <el-icon><Search /></el-icon>搜索
        </el-button>
        <el-button type="success" @click="handleAdd">
          <el-icon><Plus /></el-icon>新建落地页
        </el-button>
        <div class="toolbar-right">
          <el-button :type="marketing.enabled ? 'warning' : 'danger'" plain @click="openMarketing">
            <el-icon><Setting /></el-icon>
            营销元素{{ marketing.enabled ? "（已开启）" : "（已全部关闭）" }}
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- 营销元素开关 -->
    <el-dialog v-model="marketingVisible" title="分类落地页 营销元素开关" width="560px">
      <el-alert type="warning" :closable="false" show-icon style="margin-bottom: 16px">
        <template #title>分类落地页对所有访客显示同一份内容</template>
        <div style="font-size: 12px; line-height: 1.6">
          可在这里一键关闭全部营销元素（或单独关闭某一项），无需改代码或下线页面。关闭后商品图、标题、价格、折扣和订购按钮不受影响。
        </div>
      </el-alert>

      <el-form label-width="120px">
        <el-form-item label="总开关">
          <el-switch
            v-model="marketing.enabled"
            :active-value="1"
            :inactive-value="0"
            active-text="开启"
            inactive-text="全部关闭"
          />
          <div class="form-tip">关闭后，下面所有项一律不显示</div>
        </el-form-item>

        <el-divider content-position="left">单项控制</el-divider>

        <el-form-item v-for="opt in marketingOptions" :key="opt.key" :label="opt.label">
          <el-switch v-model="marketing[opt.key]" :active-value="1" :inactive-value="0" :disabled="!marketing.enabled" />
          <span class="form-tip" style="margin-left: 10px">{{ opt.tip }}</span>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="marketingVisible = false">取消</el-button>
        <el-button type="danger" plain @click="disableAllMarketing">一键全部关闭</el-button>
        <el-button type="primary" :loading="marketingSaving" @click="saveMarketing">保存</el-button>
      </template>
    </el-dialog>

    <!-- 列表 -->
    <el-card class="table-card" shadow="never">
      <el-table :data="tableData" v-loading="loading" stripe border style="width: 100%">
        <el-table-column prop="name" label="名称" min-width="160" show-overflow-tooltip />
        <el-table-column label="模板" width="155" align="center">
          <template #default="{ row }">
            <el-tag size="small" :type="templateTagType(row.template)">
              {{ templateLabel(row.template) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="蜜罐分流" width="96" align="center">
          <template #default="{ row }">
            <el-tag size="small" :type="row.cloak_enabled === 0 ? 'info' : 'warning'">
              {{ row.cloak_enabled === 0 ? "直跳" : "已启用" }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="公开链接" min-width="240">
          <template #default="{ row }">
            <div class="link-cell">
              <span class="link-text">/c/{{ row.slug }}</span>
              <el-button size="small" type="primary" link @click="openDomainDialog(row)">预览</el-button>
              <el-button size="small" type="primary" link @click="openDomainDialog(row, 'copy')">复制</el-button>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="商品数" width="90" align="center">
          <template #default="{ row }">
            <el-tag type="info" size="small">{{ row.item_count ?? (row.items ? row.items.length : 0) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="访客(UV)" width="100" align="center">
          <template #default="{ row }">
            <span v-if="row.stats">{{ row.stats.uv }}</span>
            <span v-else class="stats-empty">-</span>
          </template>
        </el-table-column>
        <el-table-column label="点击人数" width="100" align="center">
          <template #default="{ row }">
            <span v-if="row.stats">{{ row.stats.click_uv }}</span>
            <span v-else class="stats-empty">-</span>
          </template>
        </el-table-column>
        <el-table-column label="点击率" width="110" align="center">
          <template #default="{ row }">
            <el-tag
              v-if="row.stats && row.stats.uv > 0"
              size="small"
              :type="clickRateColor(row.stats.uv_click_rate)"
              :title="statsTitle(row.stats)"
            >
              {{ row.stats.uv_click_rate }}%
            </el-tag>
            <span v-else class="stats-empty">暂无数据</span>
          </template>
        </el-table-column>
        <el-table-column label="点击后看到正品" width="130" align="center">
          <template #default="{ row }">
            <el-tag
              v-if="row.stats && row.stats.clicks > 0"
              size="small"
              :type="row.stats.pass_rate >= 80 ? 'success' : row.stats.pass_rate >= 50 ? 'warning' : 'danger'"
              :title="`跳真实商品 ${row.stats.to_product} 次 / 被蜜罐打回首页 ${row.stats.to_home} 次`"
            >
              {{ row.stats.pass_rate }}%
            </el-tag>
            <span v-else class="stats-empty">-</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small">
              {{ row.status === "active" ? "启用" : "停用" }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="updated_at" label="更新时间" width="180" show-overflow-tooltip />
        <el-table-column label="操作" width="160" align="center" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="warning" link @click="handleEdit(row)">
              <el-icon><Edit /></el-icon>编辑
            </el-button>
            <el-button size="small" type="danger" link @click="handleDelete(row)">
              <el-icon><Delete /></el-icon>删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination
          v-model:current-page="pagination.current"
          v-model:page-size="pagination.size"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          :total="pagination.total"
          @size-change="loadData"
          @current-change="loadData"
        />
      </div>
    </el-card>

    <!-- 编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="form.id ? '编辑分类落地页' : '新建分类落地页'"
      width="960px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-form :model="form" label-width="120px">
        <el-form-item label="名称" required>
          <el-input v-model="form.name" placeholder="内部名称，便于识别" />
        </el-form-item>
        <el-form-item label="slug（链接）">
          <el-input v-model="form.slug" placeholder="留空则按名称自动生成" @input="slugTouched = true">
            <template #prepend>/c/</template>
          </el-input>
          <div class="form-tip">英文名称会转成链接；中文名称会生成一段随机链接，也可以自己改</div>
        </el-form-item>
        <el-form-item label="页面标题">
          <el-input v-model="form.title" placeholder="合集标题，同时作为页眉品牌名" />
        </el-form-item>
        <el-form-item label="促销横幅">
          <el-input v-model="form.banner_text" placeholder="顶部橙色促销条文案，留空则用默认；如：夏季特惠 · 全场8折" />
        </el-form-item>
        <el-form-item label="使用蜜罐规则">
          <el-switch
            v-model="form.cloak_enabled"
            :active-value="1"
            :inactive-value="0"
            active-text="启用蜜罐分流"
            inactive-text="不使用（直接跳转）"
          />
          <div class="form-tip">
            {{
              form.cloak_enabled === 0
                ? "关闭后点击卡片直接 302 跳转目标地址（不校验 em 与地区/机器人，不注入指纹脚本，仍保留点击率统计）"
                : "开启后点击卡片按下方蜜罐规则分流：真实访客跳目标商品/链接，蜜罐或无 em 流量跳蜜罐跳转 URL"
            }}
          </div>
        </el-form-item>
        <el-form-item v-if="form.cloak_enabled !== 0" label="蜜罐规则" required>
          <el-select
            v-model="form.cloak_rule_id"
            placeholder="选择整页统一使用的蜜罐规则（如西班牙规则）"
            clearable
            filterable
            style="width: 100%"
          >
            <el-option v-for="r in cloakRules" :key="r.id" :label="r.name" :value="r.id" />
          </el-select>
          <div class="form-tip">整页用这条规则判断地区/机器人等；未选则回退到每个真实商品各自的规则</div>
        </el-form-item>
        <el-form-item label="页面模板">
          <el-select v-model="form.template" placeholder="选择分类落地页模板" style="width: 100%">
            <el-option v-for="tpl in templateOptions" :key="tpl.value" :label="tpl.label" :value="tpl.value">
              <div style="display: flex; justify-content: space-between; gap: 12px">
                <span>{{ tpl.label }}</span>
                <span style="color: #909399; font-size: 12px">{{ tpl.tip }}</span>
              </div>
            </el-option>
          </el-select>
          <div class="form-tip">所有模板均兼容指纹识别与点击统计；新模板支持单品转化模块及下方自定义 AI 文案</div>
        </el-form-item>
        <el-form-item label="页面语言">
          <el-select
            v-model="form.language"
            placeholder="选择落地页展示语言（留空自动按商品国家或链接前缀识别）"
            clearable
            filterable
            style="width: 100%"
          >
            <el-option v-for="l in languageOptions" :key="l.value" :label="l.label" :value="l.value" />
          </el-select>
          <div class="form-tip">已覆盖全站 25 国语言；未选时自动根据首件商品国家或 slug 前缀（如 si-）切换当地语言</div>
        </el-form-item>
        <el-form-item v-if="form.cloak_enabled !== 0" label="蜜罐跳转URL">
          <el-input v-model="form.home_redirect_url" placeholder="判定为蜜罐流量时跳转的地址，留空则回本站根 /" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch
            v-model="form.status"
            active-value="active"
            inactive-value="inactive"
            active-text="启用"
            inactive-text="停用"
          />
        </el-form-item>

        <el-divider content-position="left">
          商品 / 跳转卡片（支持选站内商品，也支持直接填指定跳转地址；第 1 项为主图大卡）
        </el-divider>

        <div class="items-editor">
          <div v-for="(item, index) in form.items" :key="index" class="item-row">
            <div class="item-index">{{ index + 1 }}</div>

            <!-- 自定义展示图片：可上传，也可直接填图片地址 -->
            <div class="item-img-col">
              <el-upload
                class="item-uploader"
                :show-file-list="false"
                :http-request="(opt: any) => handleItemUpload(opt, item)"
                accept="image/*"
              >
                <img v-if="item.image" :src="item.image" class="item-img" />
                <div v-else class="item-img-placeholder">
                  <el-icon><Plus /></el-icon>
                  <span>上传图片</span>
                </div>
              </el-upload>
              <el-button v-if="item.image" size="small" type="danger" link @click="item.image = ''">清除封面</el-button>
            </div>

            <div class="item-fields">
              <div class="item-mode-bar">
                <el-radio-group v-model="item.link_type" size="small" @change="onItemModeChange(item)">
                  <el-radio-button value="product">选择商品</el-radio-button>
                  <el-radio-button value="url">指定跳转地址</el-radio-button>
                </el-radio-group>

                <template v-if="item.link_type !== 'url'">
                  <template v-if="item.target_product_id">
                    <el-tag type="success" size="small">
                      真实商品 #{{ item.target_product_id }}
                      <template v-if="item.product_title">· {{ item.product_title }}</template>
                    </el-tag>
                    <el-button size="small" type="primary" link @click="openProductPicker(index)">更换商品</el-button>
                  </template>
                  <template v-else>
                    <el-button size="small" type="primary" @click="openProductPicker(index)">
                      <el-icon><Search /></el-icon>从商品列表选择真实商品
                    </el-button>
                  </template>
                </template>
                <el-tag v-else type="warning" size="small">无需选商品 · 过蜜罐规则后 302 跳转</el-tag>
              </div>

              <template v-if="item.link_type === 'url'">
                <el-input
                  v-model="item.target_url"
                  clearable
                  placeholder="必填：指定跳转地址，如 https://shop.example.com/products/xxx 或 /product/123"
                />
                <el-input v-model="item.title" clearable placeholder="卡片展示标题（留空则使用页面标题）" />
                <div class="item-price-row">
                  <el-input v-model="item.price" clearable placeholder="展示售价（可选，如 49.99 或 €49.99）" />
                  <el-input v-model="item.origin_price" clearable placeholder="划线原价（可选，自动算折扣，如 99.99）" />
                </div>
                <el-input
                  v-model="item.image"
                  clearable
                  placeholder="封面图地址（可左侧上传走图床，或直接粘贴 https://... 图片链接）"
                />
                <div class="form-tip">
                  {{
                    form.cloak_enabled === 0
                      ? "当前未开启蜜罐规则：点击后直接 302 跳转上述地址（自动透传 URL 参数并统计点击率）。"
                      : "点击后走 /go 经整页蜜罐规则与点击统计：真实访客 302 跳转上述地址（自动透传 em 等参数），蜜罐流量跳蜜罐跳转 URL。"
                  }}
                </div>
              </template>

              <template v-else>
                <el-input
                  v-model="item.target_url"
                  clearable
                  placeholder="可选：覆盖跳转地址（留空默认跳该商品页；填外部链接则复用商品信息并跳此地址）"
                />
                <el-input
                  v-model="item.image"
                  clearable
                  placeholder="封面图地址，如 https://example.com/cover.webp；留空则用商品主图"
                />
                <div class="form-tip">标题与价格取自真实商品。第 1 项是大图卡片，后面是缩略图链接；封面可自定义上传。</div>
              </template>
            </div>

            <div class="item-actions">
              <el-button size="small" :disabled="index === 0" circle @click="moveItem(index, -1)">
                <el-icon><ArrowUp /></el-icon>
              </el-button>
              <el-button size="small" :disabled="index === form.items.length - 1" circle @click="moveItem(index, 1)">
                <el-icon><ArrowDown /></el-icon>
              </el-button>
              <el-button size="small" type="danger" circle @click="removeItem(index)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
          </div>

          <div class="add-item-actions">
            <el-button class="add-item-btn" @click="addItem('product')">
              <el-icon><Plus /></el-icon>添加商品
            </el-button>
            <el-button class="add-item-btn" type="primary" plain @click="addItem('url')">
              <el-icon><Link /></el-icon>添加指定跳转链接
            </el-button>
          </div>
        </div>

        <el-collapse v-model="customCollapse" style="margin-top: 18px">
          <el-collapse-item name="custom" title="自定义文案 / AI 测评文章（可选，留空自动使用对应语言默认高转化模板）">
            <el-form-item label="隐藏价格折扣">
              <el-switch v-model="customEditor.hide_price" active-text="隐藏价格与折扣标" inactive-text="正常显示" />
              <span class="form-tip" style="margin-left: 10px">仅放正常展示品、不想暴露价格/折扣时打开</span>
            </el-form-item>
            <el-form-item label="自定义主标题">
              <el-input v-model="customEditor.headline" placeholder="留空则自动使用第 1 个商品的标题" clearable />
            </el-form-item>
            <el-form-item label="自定义导语">
              <el-input v-model="customEditor.lead" placeholder="留空则使用上方的促销横幅文案" clearable />
            </el-form-item>
            <el-form-item label="主按钮文案">
              <el-input v-model="customEditor.cta_text" placeholder="留空则按页面语言自动匹配按钮文案" clearable />
            </el-form-item>
            <el-form-item label="AI 测评正文">
              <el-input
                v-model="customEditor.article_text"
                type="textarea"
                :rows="6"
                placeholder="可粘贴 AI 生成的评测正文段落；换行分段，行首加 ## 可作为小标题（主要在测评软文 / Shopify 模板展示）"
              />
            </el-form-item>
            <el-form-item label="结论 / 评语标题">
              <el-input v-model="customEditor.verdict_title" placeholder="例如：编辑团队实测结论（留空用默认）" clearable />
            </el-form-item>
            <el-form-item label="结论 / 评语内容">
              <el-input
                v-model="customEditor.verdict_text"
                type="textarea"
                :rows="2"
                placeholder="编辑总结或买手推荐理由（留空用多语默认文案）"
              />
            </el-form-item>
            <el-form-item label="核心卖点">
              <el-input
                v-model="customEditor.bullets_text"
                type="textarea"
                :rows="3"
                placeholder="每行 1 条核心卖点（留空用默认）"
              />
            </el-form-item>
            <el-form-item label="自定义评论">
              <div class="custom-list">
                <div v-for="(rv, idx) in customEditor.reviews" :key="idx" class="custom-list-row">
                  <el-input v-model="rv.name" placeholder="买家姓名" style="width: 130px" />
                  <el-input v-model="rv.city" placeholder="城市" style="width: 110px" />
                  <el-input v-model="rv.text" placeholder="真实感评论内容" style="flex: 1" />
                  <el-button size="small" type="danger" link @click="customEditor.reviews.splice(idx, 1)"> 删除 </el-button>
                </div>
                <el-button size="small" @click="customEditor.reviews.push({ name: '', city: '', text: '' })">
                  + 添加买家评论
                </el-button>
              </div>
            </el-form-item>
            <el-form-item label="自定义 FAQ">
              <div class="custom-list">
                <div v-for="(fq, idx) in customEditor.faqs" :key="idx" class="custom-list-row">
                  <el-input v-model="fq.q" placeholder="常见问题" style="width: 220px" />
                  <el-input v-model="fq.a" placeholder="解答内容" style="flex: 1" />
                  <el-button size="small" type="danger" link @click="customEditor.faqs.splice(idx, 1)"> 删除 </el-button>
                </div>
                <el-button size="small" @click="customEditor.faqs.push({ q: '', a: '' })"> + 添加 FAQ </el-button>
              </div>
            </el-form-item>
          </el-collapse-item>
        </el-collapse>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">保存</el-button>
      </template>
    </el-dialog>

    <!-- 商品选择器 -->
    <el-dialog v-model="pickerVisible" title="选择真实商品" width="800px" append-to-body destroy-on-close>
      <div class="picker-toolbar">
        <el-input
          v-model="pickerSearch"
          placeholder="搜索商品标题"
          clearable
          style="width: 220px"
          @keyup.enter="handlePickerSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-select
          v-model="pickerCountry"
          placeholder="全部国家"
          clearable
          filterable
          style="width: 180px"
          @change="handlePickerSearch"
        >
          <el-option v-for="c in countryOptions" :key="c.country" :label="`${c.country} (${c.count})`" :value="c.country" />
        </el-select>
        <el-button type="primary" @click="handlePickerSearch">
          <el-icon><Search /></el-icon>搜索
        </el-button>
      </div>

      <div v-loading="pickerLoading" class="picker-grid">
        <div v-for="p in pickerProducts" :key="p.id" class="picker-card" @click="selectProduct(p)">
          <img v-if="p.image_urls && p.image_urls[0]" :src="p.image_urls[0]" class="picker-img" />
          <div v-else class="picker-img picker-img-empty">
            <el-icon><Box /></el-icon>
          </div>
          <div class="picker-info">
            <div class="picker-title">{{ p.title }}</div>
            <div class="picker-meta">
              <span class="picker-price">¥{{ p.sell_price }}</span>
              <span class="picker-id">#{{ p.id }}</span>
            </div>
          </div>
        </div>
        <el-empty v-if="!pickerLoading && pickerProducts.length === 0" description="没有找到商品" />
      </div>

      <div class="pagination">
        <el-pagination
          v-model:current-page="pickerPagination.current"
          v-model:page-size="pickerPagination.size"
          layout="total, prev, pager, next"
          :total="pickerPagination.total"
          @current-change="loadPickerProducts"
        />
      </div>
    </el-dialog>

    <el-dialog v-model="domainDialogVisible" title="选择预览域名" width="500px" :close-on-click-modal="false">
      <div v-if="currentLinkPage" class="domain-select-dialog">
        <div class="page-info">
          <h4>{{ currentLinkPage.name }}</h4>
          <p>/c/{{ currentLinkPage.slug }}</p>
        </div>
        <el-radio-group v-model="selectedDomain" class="domain-options">
          <el-radio v-for="domain in domainConfigs" :key="domain.id" :value="domain" class="domain-option">
            <div class="domain-card">
              <div class="domain-header">
                <span class="domain-name">{{ domain.name }}</span>
                <el-tag :type="domain.is_active ? 'success' : 'info'" size="small">
                  {{ domain.is_active ? "启用" : "禁用" }}
                </el-tag>
                <el-tag v-if="domain.is_wildcard" type="warning" size="small">通配符域名</el-tag>
              </div>
              <div class="domain-url">
                <el-icon><Link /></el-icon>
                <span>{{ buildPageUrl(currentLinkPage, domain) }}</span>
              </div>
              <div v-if="domain.description" class="domain-description">{{ domain.description }}</div>
            </div>
          </el-radio>
        </el-radio-group>
      </div>
      <template #footer>
        <el-button @click="domainDialogVisible = false">取消</el-button>
        <el-button
          :type="domainDialogAction === 'copy' ? 'primary' : 'default'"
          :disabled="!selectedDomain"
          @click="confirmCopyLink"
        >
          复制链接
        </el-button>
        <el-button
          :type="domainDialogAction === 'preview' ? 'primary' : 'default'"
          :disabled="!selectedDomain"
          @click="confirmPreviewLink"
        >
          预览
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Search, Plus, Edit, Delete, ArrowUp, ArrowDown, Box, Setting, Link } from "@element-plus/icons-vue";
import { uploadImg } from "@/api/modules/upload";
import { getProductListApi, getProductCountryStatsApi, type Product } from "@/api/modules/product";
import { cloakRuleApi, type CloakRule } from "@/api/modules/cloakRule";
import { getDomainConfigs, type DomainConfig } from "@/api/modules/domainConfig";
import {
  getCategoryPageListApi,
  getCategoryPageApi,
  createCategoryPageApi,
  updateCategoryPageApi,
  deleteCategoryPageApi,
  getMarketingSettingsApi,
  updateMarketingSettingsApi,
  type CategoryPage,
  type CategoryPageItem,
  type CategoryPageCustomContent,
  type CategoryPageReview,
  type CategoryPageFaq,
  type MarketingSettings
} from "@/api/modules/categoryPage";

// ==================== 营销元素开关 ====================
// 支持在后台一键关闭营销元素，无需改代码或下线页面。
const marketingVisible = ref(false);
const marketingSaving = ref(false);
const marketing = reactive<MarketingSettings>({
  enabled: 0,
  countdown: 0,
  toast: 0,
  viewers: 0,
  hot_badge: 0,
  scarcity: 0,
  rating: 0,
  trust: 0
});

const marketingOptions: { key: keyof MarketingSettings; label: string; tip: string }[] = [
  { key: "toast", label: "最近购买弹窗", tip: "风险最高，审核有异议先关这个" },
  { key: "countdown", label: "顶部倒计时", tip: "每位访客15分钟的限时优惠" },
  { key: "viewers", label: "正在浏览人数", tip: "卡片上的“N人正在浏览”" },
  { key: "scarcity", label: "库存与今日已售", tip: "“仅剩X件”和库存进度条" },
  { key: "hot_badge", label: "热销角标", tip: "图片右上角的 🔥 最热销" },
  { key: "rating", label: "评分与评价数", tip: "★★★★★ 4.8 (1243)" },
  { key: "trust", label: "货到付款 / 免费配送", tip: "信任标签，风险最低，建议保留" }
];

const loadMarketing = async () => {
  try {
    const res = await getMarketingSettingsApi();
    if (res.code === 200 && res.data) Object.assign(marketing, res.data);
  } catch (e) {
    console.error("获取营销开关失败:", e);
  }
};

const openMarketing = async () => {
  await loadMarketing();
  marketingVisible.value = true;
};

const disableAllMarketing = () => {
  (Object.keys(marketing) as (keyof MarketingSettings)[]).forEach(k => {
    marketing[k] = 0;
  });
};

const saveMarketing = async () => {
  marketingSaving.value = true;
  try {
    const res = await updateMarketingSettingsApi({ ...marketing });
    if (res.code === 200) {
      if (res.data) Object.assign(marketing, res.data);
      ElMessage.success(marketing.enabled ? "已保存" : "已关闭全部营销元素");
      marketingVisible.value = false;
    } else {
      ElMessage.error(res.message || "保存失败");
    }
  } catch (e) {
    console.error("保存营销开关失败:", e);
    ElMessage.error("保存失败");
  } finally {
    marketingSaving.value = false;
  }
};

// 商品卡点击率配色：越高说明落地页越吸引人
const clickRateColor = (rate: number): "success" | "warning" | "info" | "danger" => {
  if (rate >= 20) return "success";
  if (rate >= 10) return "warning";
  if (rate > 0) return "info";
  return "danger";
};

// 悬停显示统计明细
const statsTitle = (s: any) => {
  if (!s) return "";
  return [
    `统计范围：最近 ${s.days} 天`,
    `落地页访问 ${s.views} 次 / 去重访客 ${s.uv} 人`,
    `商品卡点击 ${s.clicks} 次 / 点击人数 ${s.click_uv} 人`,
    `点击率(按人) ${s.uv_click_rate}%  点击率(按次) ${s.click_rate}%`,
    `点击后：跳真实商品 ${s.to_product} 次，被蜜罐打回首页 ${s.to_home} 次`
  ].join("\n");
};

// 分类落地页模板选项（7 套，全部内置 13 国欧洲语言支持）
const templateOptions = [
  { value: "linktree", label: "原版 Linktree（默认）", tip: "粗黑描边 + 50% OFF 贴纸风" },
  { value: "shopify-store", label: "Shopify 独立站入口页", tip: "官方品牌店 · 保障/流程/好评/FAQ" },
  { value: "cod-bridge", label: "欧洲 COD 爆款直通页", tip: "Trustpilot 5绿星 · 翠绿高转化按钮" },
  { value: "eu-boutique", label: "欧洲精品买手店入口页", tip: "高客单亚麻质感 · 谷歌审核友好" },
  { value: "advertorial-presell", label: "欧洲测评软文预热页", tip: "支持粘贴 AI 深度测评文章" },
  { value: "bio-minimal", label: "高奢社媒橱窗风", tip: "奶油柔和竖屏 + 3步礼遇与口碑" },
  { value: "christmas-sale", label: "🎄 圣诞节限定特惠版", tip: "飘雪 + 可点击摇晃神秘礼盒" },
  { value: "link-emerald", label: "祖母绿单屏高转化版", tip: "一屏全收 · 微斜大卡 + 双诱因动作条 + 引导小手" }
];

const templateLabel = (tpl?: string) => {
  const hit = templateOptions.find(o => o.value === (tpl || "linktree"));
  return hit ? hit.label : "原版 Linktree（默认）";
};

const templateTagType = (tpl?: string): "success" | "warning" | "info" | "danger" | "primary" => {
  switch (tpl) {
    case "christmas-sale":
      return "danger";
    case "shopify-store":
    case "cod-bridge":
    case "link-emerald":
      return "success";
    case "advertorial-presell":
    case "eu-boutique":
      return "warning";
    case "bio-minimal":
      return "primary";
    default:
      return "info";
  }
};

// 页面语言选项（覆盖系统支持的全部欧洲及海外国家，共 25 种原生本地化文案）
const languageOptions = [
  { label: "斯洛文尼亚语 · 斯洛文尼亚 (sl / SI)", value: "sl" },
  { label: "斯洛伐克语 · 斯洛伐克 (sk / SK)", value: "sk" },
  { label: "西班牙语 · 西班牙 (es / ES)", value: "es" },
  { label: "波兰语 · 波兰 (pl / PL)", value: "pl" },
  { label: "捷克语 · 捷克 (cs / CZ)", value: "cs" },
  { label: "匈牙利语 · 匈牙利 (hu / HU)", value: "hu" },
  { label: "克罗地亚语 · 克罗地亚 (hr / HR)", value: "hr" },
  { label: "立陶宛语 · 立陶宛 (lt / LT)", value: "lt" },
  { label: "拉脱维亚语 · 拉脱维亚 (lv / LV)", value: "lv" },
  { label: "爱沙尼亚语 · 爱沙尼亚 (et / EE)", value: "et" },
  { label: "罗马尼亚语 · 罗马尼亚 (ro / RO)", value: "ro" },
  { label: "保加利亚语 · 保加利亚 (bg / BG)", value: "bg" },
  { label: "希腊语 · 希腊 (el / GR)", value: "el" },
  { label: "德语 · 德国 / 奥地利 / 瑞士 (de / DE·AT·CH)", value: "de" },
  { label: "意大利语 · 意大利 (it / IT)", value: "it" },
  { label: "葡萄牙语 · 葡萄牙 (pt / PT)", value: "pt" },
  { label: "法语 · 法国 / 比利时 (fr / FR·BE)", value: "fr" },
  { label: "荷兰语 · 荷兰 (nl / NL)", value: "nl" },
  { label: "瑞典语 · 瑞典 (sv / SE)", value: "sv" },
  { label: "芬兰语 · 芬兰 (fi / FI)", value: "fi" },
  { label: "丹麦语 · 丹麦 (da / DK)", value: "da" },
  { label: "挪威语 · 挪威 (nb / NO)", value: "nb" },
  { label: "塞尔维亚语 · 塞尔维亚 / 波黑 / 黑山 (sr / RS)", value: "sr" },
  { label: "英语 · 英国 / 美国 / 爱尔兰 (en / GB·US)", value: "en" },
  { label: "日语 · 日本 (ja / JP)", value: "ja" }
];

const cloakRules = ref<CloakRule[]>([]);
const loadCloakRules = async () => {
  try {
    const { data } = await cloakRuleApi.getCloakRules({ page: 1, size: 200, is_active: 1 });
    cloakRules.value = (data as any).list || [];
  } catch (e) {
    // 忽略，下拉为空不影响其他操作
  }
};

const loading = ref(false);
const submitLoading = ref(false);
const tableData = ref<CategoryPage[]>([]);
const searchKeyword = ref("");
const dialogVisible = ref(false);

const pagination = reactive({ current: 1, size: 20, total: 0 });

type EditItem = CategoryPageItem & { product_title?: string };
type EditForm = Omit<CategoryPage, "items"> & { id: number | null; items: EditItem[] };

const defaultForm = (): EditForm => ({
  id: null,
  name: "",
  slug: "",
  title: "",
  banner_text: "",
  home_redirect_url: "",
  cloak_enabled: 1,
  cloak_rule_id: null,
  language: "",
  template: "linktree",
  items: [],
  status: "active"
});
const form = reactive<EditForm>(defaultForm());
const slugTouched = ref(false);
const customCollapse = ref<string[]>([]);

const defaultCustomEditor = () => ({
  hide_price: false,
  headline: "",
  lead: "",
  cta_text: "",
  article_text: "",
  verdict_title: "",
  verdict_text: "",
  bullets_text: "",
  reviews: [] as CategoryPageReview[],
  faqs: [] as CategoryPageFaq[]
});
const customEditor = reactive(defaultCustomEditor());

const loadCustomEditor = (cc?: CategoryPageCustomContent | null) => {
  Object.assign(customEditor, defaultCustomEditor());
  if (!cc || typeof cc !== "object") {
    customCollapse.value = [];
    return;
  }
  customEditor.hide_price = Boolean(cc.hide_price);
  customEditor.headline = cc.headline || "";
  customEditor.lead = cc.lead || "";
  customEditor.cta_text = cc.cta_text || "";
  customEditor.article_text = Array.isArray(cc.article_paragraphs) ? cc.article_paragraphs.join("\n\n") : "";
  customEditor.verdict_title = cc.verdict_title || "";
  customEditor.verdict_text = cc.verdict_text || "";
  customEditor.bullets_text = Array.isArray(cc.bullets) ? cc.bullets.join("\n") : "";
  customEditor.reviews = Array.isArray(cc.reviews) ? cc.reviews.map(r => ({ ...r })) : [];
  customEditor.faqs = Array.isArray(cc.faqs) ? cc.faqs.map(f => ({ ...f })) : [];
  const hasAny =
    customEditor.hide_price ||
    Boolean(customEditor.headline || customEditor.lead || customEditor.cta_text || customEditor.article_text) ||
    Boolean(customEditor.verdict_title || customEditor.verdict_text || customEditor.bullets_text) ||
    customEditor.reviews.length > 0 ||
    customEditor.faqs.length > 0;
  customCollapse.value = hasAny ? ["custom"] : [];
};

const buildCustomPayload = (): CategoryPageCustomContent | null => {
  const out: CategoryPageCustomContent = {};
  if (customEditor.hide_price) out.hide_price = true;
  if (customEditor.headline.trim()) out.headline = customEditor.headline.trim();
  if (customEditor.lead.trim()) out.lead = customEditor.lead.trim();
  if (customEditor.cta_text.trim()) out.cta_text = customEditor.cta_text.trim();
  if (customEditor.verdict_title.trim()) out.verdict_title = customEditor.verdict_title.trim();
  if (customEditor.verdict_text.trim()) out.verdict_text = customEditor.verdict_text.trim();
  const paras = customEditor.article_text
    .split(/\r?\n\s*\r?\n|\r?\n/)
    .map(s => s.trim())
    .filter(Boolean);
  if (paras.length) out.article_paragraphs = paras;
  const bullets = customEditor.bullets_text
    .split(/\r?\n/)
    .map(s => s.trim())
    .filter(Boolean);
  if (bullets.length) out.bullets = bullets;
  const reviews = customEditor.reviews
    .map(r => ({ name: r.name.trim(), city: r.city.trim(), text: r.text.trim() }))
    .filter(r => r.text);
  if (reviews.length) out.reviews = reviews;
  const faqs = customEditor.faqs.map(f => ({ q: f.q.trim(), a: f.a.trim() })).filter(f => f.q && f.a);
  if (faqs.length) out.faqs = faqs;
  return Object.keys(out).length ? out : null;
};

const suggestSlug = (name: string) => {
  const latin = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  if (latin) return latin;
  return "p-" + Math.random().toString(36).slice(2, 10);
};

watch(
  () => form.name,
  name => {
    if (form.id || slugTouched.value) return;
    const latin = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);
    if (latin) {
      form.slug = latin;
      return;
    }
    if (!name.trim()) {
      form.slug = "";
      return;
    }
    if (!form.slug) form.slug = suggestSlug(name);
  }
);

const loadData = async () => {
  loading.value = true;
  try {
    const { data } = await getCategoryPageListApi({
      page: pagination.current,
      size: pagination.size,
      keyword: searchKeyword.value || undefined
    });
    tableData.value = data.list;
    pagination.total = data.total;
  } catch (e) {
    ElMessage.error("获取列表失败");
  } finally {
    loading.value = false;
  }
};

const resetForm = () => {
  Object.assign(form, defaultForm());
  loadCustomEditor(null);
};

const handleAdd = () => {
  resetForm();
  slugTouched.value = false;
  dialogVisible.value = true;
};

const handleEdit = async (row: CategoryPage) => {
  try {
    const { data } = await getCategoryPageApi(row.id!);
    Object.assign(form, {
      id: data.id,
      name: data.name,
      slug: data.slug,
      title: data.title || "",
      banner_text: data.banner_text || "",
      home_redirect_url: data.home_redirect_url || "",
      cloak_enabled: data.cloak_enabled === 0 ? 0 : 1,
      cloak_rule_id: data.cloak_rule_id ?? null,
      language: data.language || "",
      template: data.template || "linktree",
      items: Array.isArray(data.items)
        ? (data.items as EditItem[]).map(it => {
            const pid = String(it.target_product_id || "").trim();
            const url = String(it.target_url || "").trim();
            const mode = it.link_type === "url" || (!it.link_type && !pid && Boolean(url)) ? "url" : "product";
            return {
              ...it,
              link_type: mode,
              target_product_id: pid,
              target_url: url,
              title: it.title || "",
              price: it.price || "",
              origin_price: it.origin_price || "",
              image: it.image || ""
            };
          })
        : [],
      status: data.status || "active"
    });
    loadCustomEditor(data.custom_content || null);
    dialogVisible.value = true;
  } catch (e) {
    ElMessage.error("获取详情失败");
  }
};

const handleDelete = (row: CategoryPage) => {
  ElMessageBox.confirm(`确定删除落地页 "${row.name}" 吗？`, "删除确认", {
    confirmButtonText: "确定删除",
    cancelButtonText: "取消",
    type: "warning",
    confirmButtonClass: "el-button--danger"
  }).then(async () => {
    try {
      await deleteCategoryPageApi(row.id!);
      ElMessage.success("删除成功");
      loadData();
    } catch (e) {
      ElMessage.error("删除失败");
    }
  });
};

const addItem = (mode: "product" | "url" = "product") => {
  form.items.push({
    link_type: mode,
    image: "",
    target_product_id: "",
    target_url: "",
    title: "",
    price: "",
    origin_price: "",
    sort: form.items.length
  });
};

const onItemModeChange = (item: EditItem) => {
  if (item.link_type === "url") {
    item.target_product_id = "";
    item.product_title = "";
  }
};

const isValidTargetUrl = (raw?: string) => {
  const url = String(raw || "").trim();
  if (!url) return false;
  return /^https?:\/\/\S+$/i.test(url) || (/^\/\S*$/.test(url) && !url.startsWith("//"));
};

const removeItem = (index: number) => {
  form.items.splice(index, 1);
};

const moveItem = (index: number, dir: number) => {
  const target = index + dir;
  if (target < 0 || target >= form.items.length) return;
  const arr = form.items;
  [arr[index], arr[target]] = [arr[target], arr[index]];
};

const handleItemUpload = async (options: any, item: EditItem) => {
  const fd = new FormData();
  fd.append("file", options.file);
  try {
    const res: any = await uploadImg(fd);
    if (res.code === 200 && res.data?.url) {
      item.image = res.data.url;
      ElMessage.success("图片上传成功");
    } else {
      ElMessage.error("图片上传失败");
    }
  } catch (e) {
    ElMessage.error("图片上传失败");
  }
};

// ============ 商品选择器 ============
const pickerVisible = ref(false);
const pickerLoading = ref(false);
const pickerProducts = ref<Product[]>([]);
const pickerSearch = ref("");
const pickerCountry = ref("");
const pickerPagination = reactive({ current: 1, size: 12, total: 0 });
const currentItemIndex = ref(-1);
const countryOptions = ref<{ country: string; count: number }[]>([]);

const loadCountryOptions = async () => {
  if (countryOptions.value.length) return;
  try {
    const { data } = await getProductCountryStatsApi();
    countryOptions.value = (data as any).stats || [];
  } catch (e) {
    // 忽略，国家下拉为空不影响选品
  }
};

const openProductPicker = (index: number) => {
  currentItemIndex.value = index;
  pickerSearch.value = "";
  pickerCountry.value = "";
  pickerPagination.current = 1;
  pickerVisible.value = true;
  loadCountryOptions();
  loadPickerProducts();
};

const handlePickerSearch = () => {
  pickerPagination.current = 1;
  loadPickerProducts();
};

const loadPickerProducts = async () => {
  pickerLoading.value = true;
  try {
    const { data } = await getProductListApi({
      page: pickerPagination.current,
      size: pickerPagination.size,
      title: pickerSearch.value || undefined,
      country: pickerCountry.value || undefined,
      product_type: "original"
    });
    pickerProducts.value = data.list;
    pickerPagination.total = data.total;
  } catch (e) {
    ElMessage.error("加载商品失败");
  } finally {
    pickerLoading.value = false;
  }
};

const selectProduct = (p: Product) => {
  const item = form.items[currentItemIndex.value];
  if (!item) return;
  // 只绑定商品ID；标题/价格/折扣前台自动取真实商品，图片不上传则用商品主图
  item.target_product_id = String(p.id);
  item.product_title = p.title;
  pickerVisible.value = false;
  ElMessage.success("已选择商品");
};

const handleSubmit = async () => {
  if (!form.name.trim()) {
    ElMessage.warning("名称不能为空");
    return;
  }
  if (!form.slug.trim()) {
    form.slug = suggestSlug(form.name);
  }
  if (form.cloak_enabled !== 0 && !form.cloak_rule_id) {
    ElMessage.warning("请选择蜜罐规则（若不需要蜜罐分流，请关闭上方“使用蜜罐规则”开关）");
    return;
  }
  for (let i = 0; i < form.items.length; i++) {
    const it = form.items[i];
    const mode = it.link_type === "url" ? "url" : "product";
    const url = String(it.target_url || "").trim();
    if (mode === "url") {
      if (!url) {
        ElMessage.warning(`第 ${i + 1} 项请填写指定跳转地址`);
        return;
      }
      if (!isValidTargetUrl(url)) {
        ElMessage.warning(`第 ${i + 1} 项跳转地址格式无效，请以 https://、http:// 或 / 开头`);
        return;
      }
      it.target_product_id = "";
    } else {
      if (!it.target_product_id && !url) {
        ElMessage.warning(`第 ${i + 1} 项请选择真实商品，或切换到“指定跳转地址”`);
        return;
      }
      if (url && !isValidTargetUrl(url)) {
        ElMessage.warning(`第 ${i + 1} 项覆盖跳转地址格式无效，请以 https://、http:// 或 / 开头`);
        return;
      }
    }
    it.target_url = url;
    it.sort = i;
  }

  submitLoading.value = true;
  try {
    const payload = {
      name: form.name,
      slug: form.slug,
      title: form.title,
      banner_text: form.banner_text,
      home_redirect_url: form.home_redirect_url,
      cloak_enabled: form.cloak_enabled === 0 ? 0 : 1,
      cloak_rule_id: form.cloak_enabled === 0 ? null : form.cloak_rule_id,
      language: form.language,
      template: form.template || "linktree",
      items: form.items,
      custom_content: buildCustomPayload(),
      status: form.status
    };
    if (form.id) {
      await updateCategoryPageApi(form.id, payload);
      ElMessage.success("更新成功");
    } else {
      await createCategoryPageApi(payload);
      ElMessage.success("创建成功");
    }
    dialogVisible.value = false;
    loadData();
  } catch (e: any) {
    ElMessage.error(e?.message || "保存失败");
  } finally {
    submitLoading.value = false;
  }
};

const domainDialogVisible = ref(false);
const domainConfigs = ref<DomainConfig[]>([]);
const selectedDomain = ref<DomainConfig | null>(null);
const currentLinkPage = ref<CategoryPage | null>(null);
const domainDialogAction = ref<"preview" | "copy">("preview");

const buildPageUrl = (page: CategoryPage, domain: DomainConfig) => {
  let host = domain.domain;
  if (domain.is_wildcard && page.language) {
    host = `${String(page.language).toLowerCase()}.${domain.domain}`;
  }
  return `${domain.protocol}://${host}/c/${page.slug}`;
};

const openDomainDialog = async (row: CategoryPage, action: "preview" | "copy" = "preview") => {
  currentLinkPage.value = row;
  domainDialogAction.value = action;
  try {
    const response = await getDomainConfigs();
    domainConfigs.value = response.data || [];
    selectedDomain.value = domainConfigs.value[0] || null;
  } catch (error) {
    console.error("加载域名配置失败:", error);
    ElMessage.error("加载域名配置失败");
    return;
  }
  if (!domainConfigs.value.length) {
    ElMessage.warning("还没有配置可预览的域名");
    return;
  }
  domainDialogVisible.value = true;
};

const currentPageUrl = () => {
  if (!currentLinkPage.value || !selectedDomain.value) {
    return "";
  }
  return buildPageUrl(currentLinkPage.value, selectedDomain.value);
};

const confirmPreviewLink = () => {
  const url = currentPageUrl();
  if (!url) {
    ElMessage.warning("请选择域名");
    return;
  }
  window.open(url, "_blank");
  ElMessage.success("正在打开分类落地页");
  domainDialogVisible.value = false;
};

const writeClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    const input = document.createElement("textarea");
    input.value = text;
    input.setAttribute("readonly", "readonly");
    input.style.position = "fixed";
    input.style.left = "-9999px";
    document.body.appendChild(input);
    input.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(input);
    return ok;
  }
};

const confirmCopyLink = async () => {
  const url = currentPageUrl();
  if (!url) {
    ElMessage.warning("请选择域名");
    return;
  }
  const ok = await writeClipboard(url);
  if (ok) {
    ElMessage.success(`已复制：${url}`);
    domainDialogVisible.value = false;
  } else {
    ElMessage.warning(`复制失败，请手动复制：${url}`);
  }
};

onMounted(() => {
  loadData();
  loadCloakRules();
  loadMarketing(); // 工具栏按钮要显示当前是开启还是已关闭
});
</script>

<style scoped>
.category-page-container {
  padding: 0;
}
.stats-empty {
  color: var(--el-text-color-placeholder);
  font-size: 12px;
}
.toolbar-right {
  margin-left: auto;
}
.search-card {
  margin-bottom: 12px;
}
.toolbar {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}
.link-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}
.link-text {
  color: #409eff;
  font-family: monospace;
}
.pagination {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
.items-editor {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.item-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
}
.item-index {
  width: 24px;
  height: 24px;
  line-height: 24px;
  text-align: center;
  background: #409eff;
  color: #fff;
  border-radius: 50%;
  font-size: 12px;
  flex-shrink: 0;
}
.item-img-col {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.item-img,
.item-img-placeholder {
  width: 80px;
  height: 80px;
  border-radius: 6px;
  object-fit: cover;
  border: 1px dashed #dcdfe6;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #909399;
  font-size: 12px;
  cursor: pointer;
  background: #fff;
}
.item-fields {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.item-mode-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.item-price-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.item-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex-shrink: 0;
}
.add-item-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.add-item-btn {
  align-self: flex-start;
}
.custom-list {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.custom-list-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.form-tip {
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
  margin-top: 4px;
}
.picker-toolbar {
  display: flex;
  gap: 10px;
  margin-bottom: 12px;
}
.picker-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 12px;
  min-height: 200px;
}
.picker-card {
  border: 1px solid #ebeef5;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.15s ease;
}
.picker-card:hover {
  border-color: #409eff;
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.2);
}
.picker-img {
  width: 100%;
  aspect-ratio: 1 / 1;
  object-fit: cover;
  background: #f0f0f0;
  display: block;
}
.picker-img-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #c0c4cc;
  font-size: 28px;
}
.picker-info {
  padding: 8px;
}
.picker-title {
  font-size: 13px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 36px;
}
.picker-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 4px;
}
.picker-price {
  color: #e4393c;
  font-weight: 700;
}
.picker-id {
  color: #909399;
  font-size: 11px;
}
.domain-select-dialog {
  padding: 8px 0 4px;
}
.page-info {
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #ebeef5;
}
.page-info h4 {
  margin: 0 0 6px;
  color: #303133;
  font-size: 16px;
}
.page-info p {
  margin: 0;
  color: #409eff;
  font-family: monospace;
  font-size: 13px;
}
.domain-options {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.domain-option {
  width: 100%;
  margin: 0;
}
.domain-option :deep(.el-radio__input) {
  display: none;
}
.domain-option :deep(.el-radio__label) {
  width: 100%;
  padding: 0;
}
.domain-card {
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 16px;
  background: #fff;
  transition: all 0.3s ease;
  cursor: pointer;
}
.domain-option:hover .domain-card {
  border-color: #409eff;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);
}
.domain-option.is-checked .domain-card {
  border-color: #409eff;
  background: #f0f9ff;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.2);
}
.domain-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.domain-name {
  font-weight: 600;
  color: #303133;
  font-size: 14px;
}
.domain-url {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #606266;
  font-size: 13px;
  word-break: break-all;
}
.domain-description {
  color: #909399;
  font-size: 12px;
  line-height: 1.4;
  margin-top: 4px;
}
</style>
