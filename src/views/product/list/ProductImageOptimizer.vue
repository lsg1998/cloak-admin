<template>
  <el-button size="small" type="primary" :icon="Picture" plain :loading="submitting" @click="open('enqueue')">
    一键优化图片
  </el-button>
  <el-button size="small" @click="open('status')">查看优化进度</el-button>

  <el-dialog
    v-model="visible"
    title="商品图片优化"
    append-to-body
    top="3vh"
    width="min(1040px, 94vw)"
    destroy-on-close
    :show-close="!submitting"
    :close-on-click-modal="false"
    :close-on-press-escape="!submitting"
    @close="stop"
  >
    <p class="help">后台队列会处理主图、规格图、详情图及已关联的评论和推荐图。原图保留，关闭后可随时查看进度。</p>
    <el-alert v-if="notice" :title="notice" type="warning" :closable="false" show-icon />
    <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon />
    <p v-if="submitting || (checking && !rows.length)" class="help">{{ stage }}</p>

    <template v-if="rows.length">
      <div class="summary">
        <strong>已处理 {{ finished }} / {{ rows.length }} 张</strong>
        <span v-if="counts.queued">排队 {{ counts.queued }}</span>
        <span v-if="counts.processing">处理中 {{ counts.processing }}</span>
        <span>已优化 {{ counts.ready || 0 }}</span>
        <span>保留原图 {{ counts.original || 0 }}</span>
        <span v-if="counts.failed" class="failed">失败 {{ counts.failed }}</span>
        <span v-if="counts.missing">未提交 {{ counts.missing }}</span>
      </div>
      <el-progress :percentage="Math.floor((finished / rows.length) * 100)" :stroke-width="8" />
      <div v-if="active.stages.length" class="stages">
        <span v-for="entry in active.stages" :key="entry">{{ entry }}</span>
        <strong v-if="active.speed != null">总下载速度 {{ size(active.speed) }}/s</strong>
      </div>
      <p v-if="totals.before" class="help">
        已优化图片合计从 {{ size(totals.before) }} 降至 {{ size(totals.after) }}，节省
        <strong>{{ size(totals.saved) }}（{{ Math.round((totals.saved / totals.before) * 100) }}%）</strong>。
        按每张图最接近且不小于 800px 的版本统计，原图较小时取可用的最大版本。实际下载量随屏幕尺寸变化。
      </p>
      <el-table :data="tableRows" row-key="source" max-height="42vh" size="small" stripe>
        <el-table-column label="图片" min-width="152" show-overflow-tooltip>
          <template #default="{ row }">{{ filename(row.source) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <span :class="{ failed: row.status === 'failed', working: row.status === 'processing' }">{{ label(row) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="进度 / 说明" min-width="200">
          <template #default="{ row }">
            <template v-if="row.status === 'processing' && row.stage === 'download'">
              <span v-if="row.downloaded_bytes != null">已下载 {{ size(row.downloaded_bytes) }}</span>
              <span v-if="row.downloaded_bytes != null && row.total_bytes > 0">
                / {{ size(row.total_bytes) }}（{{ Math.min(100, Math.floor((row.downloaded_bytes / row.total_bytes) * 100)) }}%）
              </span>
              <div v-if="row.speed_bps != null" class="working">{{ size(row.speed_bps) }}/s</div>
            </template>
            <template v-else-if="row.status === 'processing' && row.stage === 'upload' && row.uploaded_files != null">
              已上传 {{ row.uploaded_files }}<span v-if="row.total_files > 0"> / {{ row.total_files }}</span> 个文件
            </template>
            <div v-if="row.message">{{ row.message }}</div>
          </template>
        </el-table-column>
        <el-table-column label="用时" width="82" align="right">
          <template #default="{ row }">{{ elapsed(row) }}</template>
        </el-table-column>
        <el-table-column label="统计宽度" width="86" align="right">
          <template #default="{ row }">{{ row.optimized_width ? row.optimized_width + "px" : "—" }}</template>
        </el-table-column>
        <el-table-column label="原图" width="96" align="right">
          <template #default="{ row }">{{ size(row.original_bytes) }}</template>
        </el-table-column>
        <el-table-column label="优化后" width="96" align="right">
          <template #default="{ row }">{{ size(row.optimized_bytes) }}</template>
        </el-table-column>
        <el-table-column label="节省" width="96" align="right">
          <template #default="{ row }">{{ size(row.saved_bytes) }}</template>
        </el-table-column>
      </el-table>
    </template>
    <el-empty v-else-if="!checking && !submitting && !error" description="暂未找到可优化的图片" :image-size="64" />
    <template #footer>
      <el-button v-if="!submitting" :loading="checking" @click="open('status')">刷新进度</el-button>
      <el-button type="primary" :disabled="submitting" @click="visible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onDeactivated, ref } from "vue";
import { Picture } from "@element-plus/icons-vue";
import { optimizeProductImages, uploadBase64Img, type ImageOptimizationItem } from "@/api/modules/upload";

const props = defineProps<{
  product: {
    id: string | number | null;
    image_urls: string[];
    rich_text_content: string;
    specification_list: unknown[];
    variants: unknown[];
  };
  relatedImages: string[];
}>();
const emit = defineEmits<{ updateDescription: [html: string] }>();

const visible = ref(false);
const submitting = ref(false);
const checking = ref(false);
const notice = ref("");
const error = ref("");
const stage = ref("");
const rows = ref<ImageOptimizationItem[]>([]);
const counts = computed(() => {
  const values: Record<string, number> = {};
  for (const item of rows.value) values[item.status] = (values[item.status] || 0) + 1;
  return values;
});
const finished = computed(() => (counts.value.ready || 0) + (counts.value.original || 0) + (counts.value.failed || 0));
const totals = computed(() => {
  let before = 0;
  let after = 0;
  for (const row of rows.value) {
    if (row.status !== "ready" || !row.original_bytes || !row.optimized_bytes) continue;
    before += row.original_bytes;
    after += row.optimized_bytes;
  }
  return { before, after, saved: before - after };
});

const filename = (url: string) => url.split(/[?#]/)[0].split("/").pop() || "图片";
const size = (bytes?: number) => {
  if (bytes == null) return "—";
  if (bytes < 1024) return bytes + " B";
  return bytes < 1048576 ? (bytes / 1024).toFixed(1) + " KB" : (bytes / 1048576).toFixed(2) + " MB";
};

const labels = {
  queued: "排队中",
  processing: "处理中",
  ready: "已优化",
  original: "保留原图",
  failed: "失败，保留原图",
  missing: "未提交"
};
const formats = { video: "MP4", static: "WebP", animated: "动态 WebP", original: "原图" };
const stageLabels = {
  download: "下载中",
  waiting_encode: "等待转码",
  encode: "转码中",
  waiting_upload: "等待上传",
  upload: "上传中"
};
function label(item: ImageOptimizationItem) {
  if (item.status === "ready" && item.kind) return formats[item.kind];
  if (item.status === "processing" && item.stage) return stageLabels[item.stage] || labels.processing;
  return labels[item.status];
}

const active = computed(() => {
  const tasks = rows.value.filter(row => row.status === "processing");
  const stages: string[] = [];
  for (const [key, text] of Object.entries(stageLabels)) {
    const count = tasks.filter(row => row.stage === key).length;
    if (count) stages.push(text + " " + count);
  }
  const downloads = tasks.filter(row => row.stage === "download" && row.speed_bps != null);
  const speed = downloads.length ? downloads.reduce((sum, task) => sum + (task.speed_bps ?? 0), 0) : null;
  return { stages, speed, tasks };
});
// 同时处理的图片放在表格顶部，避免翻到列表末尾才能看到进度。
const tableRows = computed(() => [...active.value.tasks, ...rows.value.filter(row => row.status !== "processing")]);

function elapsed(item: ImageOptimizationItem) {
  let seconds = item.elapsed_seconds;
  if (seconds == null && item.started_at && item.status === "processing") {
    seconds = Date.now() / 1000 - item.started_at;
  }
  if (seconds == null) return "—";
  const value = Math.max(0, Math.floor(seconds));
  return value < 60 ? value + "秒" : Math.floor(value / 60) + "分" + (value % 60) + "秒";
}

let generation = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

function stop() {
  generation++;
  clearTimeout(timer);
  submitting.value = checking.value = false;
}
onBeforeUnmount(stop);
onDeactivated(() => {
  stop();
  visible.value = false;
});

function appendNotice(message: string) {
  notice.value = [notice.value, message].filter(Boolean).join(" ");
}

// 解析时不挂入页面，避免为了读取地址再下载一遍商品图片。
async function collectImages(enqueue: boolean, run: number) {
  const urls = new Set<string>();
  const inline = new Map<string, HTMLImageElement[]>();
  const add = (url: string) => {
    const value = url.trim();
    if (/^(?:https?:\/\/|\/(?:uploads|static)\/)/i.test(value)) urls.add(value);
  };
  function collect(value: unknown, imageField = false) {
    if (typeof value === "string" && imageField) add(value);
    else if (Array.isArray(value)) value.forEach(child => collect(child, imageField));
    else if (value && typeof value === "object") {
      for (const [key, child] of Object.entries(value)) {
        collect(child, /^(?:main_?image|image(?:_?urls?)?|absolutionPath|review_images)$/i.test(key));
      }
    }
  }
  collect(props.product.image_urls, true);
  collect(props.product.specification_list);
  collect(props.product.variants);
  collect(props.relatedImages, true);
  const original = props.product.rich_text_content || "";
  const template = document.createElement("template");
  template.innerHTML = original;
  template.content.querySelectorAll<HTMLImageElement>("img[src]").forEach(img => {
    const src = img.getAttribute("src")?.trim() || "";
    if (/^data:image\//i.test(src)) {
      if (!inline.has(src)) inline.set(src, []);
      inline.get(src)!.push(img);
    } else add(src);
  });
  if (!inline.size) return [...urls];
  if (!enqueue) {
    appendNotice(`另有 ${inline.size} 张内嵌图片需点击“一键优化图片”后上传。`);
    return [...urls];
  }

  let uploaded = 0;
  let processed = 0;
  for (const [src, nodes] of inline) {
    if (run !== generation) break;
    stage.value = `正在上传内嵌图片 ${++processed} / ${inline.size}`;
    try {
      const { data } = await uploadBase64Img({ base64: src });
      const url = data.url || data.fileUrl;
      if (!url) continue;
      nodes.forEach(img => img.setAttribute("src", url));
      add(url);
      uploaded++;
    } catch {
      // 保留上传失败的原始内嵌图片，其余图片继续处理。
    }
  }
  if (run !== generation) return [];
  if (uploaded) {
    if (original === props.product.rich_text_content) {
      emit("updateDescription", template.innerHTML);
      appendNotice(`已上传 ${uploaded} 张内嵌图片，请保存商品以保留新地址。`);
    } else appendNotice("商品描述已变化，未覆盖编辑内容。请重新提交内嵌图片。");
  }
  if (uploaded < inline.size) appendNotice(`${inline.size - uploaded} 张内嵌图片上传失败，已保留原图。`);
  return [...urls];
}

async function open(action: "enqueue" | "status") {
  stop();
  const run = generation;
  visible.value = true;
  error.value = notice.value = "";
  rows.value = [];
  submitting.value = action === "enqueue";
  checking.value = !submitting.value;
  stage.value = submitting.value ? "正在收集商品图片" : "正在读取优化进度";
  const items = new Map<string, ImageOptimizationItem>();
  const id = String(props.product.id ?? "");

  async function request(urls: string[], poll = false) {
    if (run !== generation) return;
    const productId = !poll && id ? id : undefined;
    checking.value = true;
    try {
      for (let i = 0; i < urls.length || (i === 0 && productId); i += 100) {
        if (submitting.value) stage.value = `正在提交第 ${i / 100 + 1} 批图片`;
        const { data } = await optimizeProductImages({
          action: poll ? "status" : action,
          urls: urls.slice(i, i + 100),
          product_id: i === 0 ? productId : undefined
        });
        if (run !== generation) return;
        if (data.note) appendNotice(data.note);
        data.items.forEach(item => items.set(item.source, item));
        rows.value = [...items.values()];
      }
      const pending = rows.value.filter(item => item.status === "queued" || item.status === "processing");
      if (pending.length)
        timer = setTimeout(
          () =>
            request(
              pending.map(item => item.source),
              true
            ),
          4000
        );
    } catch {
      if (run === generation) error.value = "部分请求未完成。请刷新进度确认已提交的任务，原图仍可使用。";
    } finally {
      if (run === generation) submitting.value = checking.value = false;
    }
  }

  try {
    await request(await collectImages(submitting.value, run));
  } catch {
    if (run !== generation) return;
    error.value = "图片收集失败，请检查商品描述后重试。";
    submitting.value = checking.value = false;
  }
}
</script>

<style scoped>
.help {
  margin: 4px 0 10px;
  line-height: 1.6;
  color: var(--el-text-color-regular);
}
.summary {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 18px;
  margin: 12px 0 6px;
}
.stages {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  margin: 8px 0;
  font-size: 13px;
}
.working,
.stages strong {
  color: var(--el-color-primary);
}
.failed {
  color: var(--el-color-danger);
}
</style>
