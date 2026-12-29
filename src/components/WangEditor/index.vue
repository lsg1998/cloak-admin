<template>
  <div :class="['editor-box', self_disabled ? 'editor-disabled' : '']">
    <Toolbar v-if="!hideToolBar" class="editor-toolbar" :editor="editorRef" :default-config="toolbarConfig" :mode="mode" />
    <Editor
      v-model="valueHtml"
      class="editor-content"
      :style="{ height }"
      :mode="mode"
      :default-config="mergedEditorConfig"
      @on-created="handleCreated"
      @on-blur="handleBlur"
      @custom-paste="handleCustomPaste"
    />
  </div>
</template>

<script setup lang="ts" name="WangEditor">
import { nextTick, computed, inject, shallowRef, onBeforeUnmount, withDefaults, defineProps, defineEmits } from "vue";
import { IToolbarConfig, IEditorConfig } from "@wangeditor/editor";
import { Editor, Toolbar } from "@wangeditor/editor-for-vue";
import { uploadImg, uploadVideo } from "@/api/modules/upload";
import "@wangeditor/editor/dist/css/style.css";
import { formContextKey, formItemContextKey } from "element-plus";

// 富文本 DOM 元素
const editorRef = shallowRef();

// 实列化编辑器
const handleCreated = (editor: any) => {
  editorRef.value = editor;
};

// 接收父组件参数，并设置默认值
interface RichEditorProps {
  value: string; // 富文本值 ==> 必传
  toolbarConfig?: Partial<IToolbarConfig>; // 工具栏配置 ==> 非必传（默认为空）
  editorConfig?: Partial<IEditorConfig>; // 编辑器配置 ==> 非必传（默认为空）
  height?: string; // 富文本高度 ==> 非必传（默认为 500px）
  mode?: "default" | "simple"; // 富文本模式 ==> 非必传（默认为 default）
  hideToolBar?: boolean; // 是否隐藏工具栏 ==> 非必传（默认为false）
  disabled?: boolean; // 是否禁用编辑器 ==> 非必传（默认为false）
}

const props = withDefaults(defineProps<RichEditorProps>(), {
  value: "",
  toolbarConfig: () => ({
    excludeKeys: []
  }),
  editorConfig: () => ({
    placeholder: "请输入内容...",
    MENU_CONF: {}
  }),
  height: "500px",
  mode: "default",
  hideToolBar: false,
  disabled: false
});

// 获取 el-form 组件上下文
const formContext = inject(formContextKey, void 0);
// 获取 el-form-item 组件上下文
const formItemContext = inject(formItemContextKey, void 0);
// 判断是否禁用上传和删除
const self_disabled = computed(() => {
  return props.disabled || formContext?.disabled;
});

// 判断当前富文本编辑器是否禁用
if (self_disabled.value) nextTick(() => editorRef.value.disable());

// 富文本的内容监听，触发父组件改变，实现双向数据绑定
const emit = defineEmits<{
  "update:value": [value: string];
  "check-validate": [];
}>();
const valueHtml = computed({
  get() {
    const html = props.value || "";
    // Imported product descriptions can contain placeholder <img src=""> nodes.
    // Slate cannot reliably track selections through these malformed image nodes.
    if (!html || !/<img\b/i.test(html)) return html;

    const doc = new DOMParser().parseFromString(html, "text/html");
    doc.querySelectorAll("img").forEach(image => {
      if (!(image.getAttribute("src") || "").trim()) image.remove();
    });
    return doc.body.innerHTML;
  },
  set(val: string) {
    // 防止富文本内容为空时，校验失败
    if (editorRef.value?.isEmpty?.()) val = "";
    emit("update:value", val);
  }
});

/**
 * @description 将常见 YouTube 链接自动转为可嵌入的 <iframe>
 * @param src 用户输入的视频地址或 <iframe> 代码
 * */
const parseYouTubeStartSeconds = (raw: string | null): number => {
  if (!raw) return 0;
  const trimmed = raw.trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  const match = trimmed.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i);
  if (!match) return 0;
  return Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0);
};

const parseYouTubeUrlToIframe = (src: string): string => {
  const trimmed = (src || "").trim();
  if (!trimmed || /^<iframe\b/i.test(trimmed)) return trimmed;

  let parsed: URL;
  try {
    parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    return trimmed;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const pathParts = parsed.pathname.split("/").filter(Boolean);
  let videoId = "";

  if (host === "youtu.be") {
    videoId = pathParts[0] || "";
  } else if (["youtube.com", "m.youtube.com", "music.youtube.com", "youtube-nocookie.com"].includes(host)) {
    if (parsed.pathname === "/watch") {
      videoId = parsed.searchParams.get("v") || "";
    } else if (["embed", "shorts", "live", "v"].includes(pathParts[0] || "")) {
      videoId = pathParts[1] || "";
    }
  }

  if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return trimmed;

  const startSeconds = parseYouTubeStartSeconds(parsed.searchParams.get("start") || parsed.searchParams.get("t"));
  const embedParams = startSeconds > 0 ? `?start=${startSeconds}` : "";
  const embedUrl = `https://www.youtube.com/embed/${videoId}${embedParams}`;
  return `<iframe src="${embedUrl}" width="100%" height="315" title="YouTube video player" frameborder="0" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
};

/**
 * @description 正文里直接 Ctrl+V 粘贴 YouTube 链接时，自动转为视频播放器节点
 * */
const handleCustomPaste = (editor: any, event: ClipboardEvent, callback: (res: boolean) => void) => {
  const plainText = event.clipboardData?.getData("text/plain")?.trim() || "";
  if (plainText && !/\s/.test(plainText)) {
    const iframeHtml = parseYouTubeUrlToIframe(plainText);
    if (/^<iframe\b/i.test(iframeHtml) && iframeHtml !== plainText) {
      event.preventDefault();
      editor.insertNode({
        type: "video",
        src: iframeHtml,
        poster: "",
        children: [{ text: "" }]
      });
      callback(false);
      return;
    }
  }
  callback(true);
};

// 图片上传前判断
const uploadImgValidate = (file: File): boolean => {
  console.log(file);
  return true;
};

// 视频上传前判断
const uploadVideoValidate = (file: File): boolean => {
  console.log("准备上传视频:", file);

  // 检查文件类型
  const allowedTypes = ["video/mp4", "video/mpeg", "video/quicktime", "video/x-msvideo", "video/webm", "video/ogg"];
  if (!allowedTypes.includes(file.type)) {
    ElMessage.error(`不支持的视频格式: ${file.type}。支持的格式：MP4, MPEG, MOV, AVI, WebM, OGG`);
    return false;
  }

  // 检查文件大小（200MB）
  const maxSize = 200 * 1024 * 1024;
  if (file.size > maxSize) {
    ElMessage.error(`视频文件过大: ${(file.size / 1024 / 1024).toFixed(2)}MB。最大支持 200MB`);
    return false;
  }

  return true;
};

type InsertFnTypeImg = (url: string, alt?: string, href?: string) => void;
type InsertFnTypeVideo = (url: string, poster?: string) => void;

const mergedEditorConfig = computed<Partial<IEditorConfig>>(() => {
  const baseConfig = props.editorConfig || {};
  const baseMenuConf = baseConfig.MENU_CONF || {};
  return {
    ...baseConfig,
    MENU_CONF: {
      ...baseMenuConf,
      insertVideo: {
        ...(baseMenuConf.insertVideo || {}),
        parseVideoSrc(src: string): string {
          return parseYouTubeUrlToIframe(src);
        }
      },
      uploadImage: {
        ...(baseMenuConf.uploadImage || {}),
        async customUpload(file: File, insertFn: InsertFnTypeImg) {
          if (!uploadImgValidate(file)) return;
          let formData = new FormData();
          formData.append("file", file);
          try {
            const { data } = await uploadImg(formData);
            // 根据你的后端接口响应格式调整
            const imageUrl = data.url || data.fileUrl || data;
            insertFn(imageUrl);
          } catch (error) {
            console.log(error);
          }
        }
      },
      uploadVideo: {
        ...(baseMenuConf.uploadVideo || {}),
        async customUpload(file: File, insertFn: InsertFnTypeVideo) {
          if (!uploadVideoValidate(file)) return;
          let formData = new FormData();
          formData.append("file", file);
          try {
            const { data } = await uploadVideo(formData);
            console.log("视频上传响应:", data);
            // 根据你的后端接口响应格式调整
            const videoUrl = data.url || data.fileUrl || data;
            if (videoUrl) {
              insertFn(videoUrl);
              ElMessage.success("视频上传成功");
            } else {
              console.error("视频上传响应中没有URL:", data);
              ElMessage.error("视频上传失败：响应格式错误");
            }
          } catch (error: any) {
            console.error("视频上传错误:", error);
            const errorMsg = error.response?.data?.msg || error.message || "视频上传失败";
            ElMessage.error(errorMsg);
          }
        }
      }
    }
  };
});

// 编辑框失去焦点时触发
const handleBlur = () => {
  formItemContext?.prop && formContext?.validateField([formItemContext.prop as string]);
};

// 组件销毁时，也及时销毁编辑器
onBeforeUnmount(() => {
  if (!editorRef.value) return;
  editorRef.value.destroy();
});

defineExpose({
  editor: editorRef
});
</script>

<style scoped lang="scss">
@import "./index.scss";
</style>
