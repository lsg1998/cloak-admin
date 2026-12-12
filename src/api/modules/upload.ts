import { Upload } from "@/api/interface/index";
import http from "@/api";

/**
 * @name 文件上传模块
 */
// 图片上传
export const uploadImg = (params: FormData) => {
  return http.post<Upload.ResFileUrl>("/admin/upload/image", params, { cancel: false });
};

// Base64图片上传
export const uploadBase64Img = (params: { base64: string }) => {
  return http.post<Upload.ResFileUrl>("/admin/upload/base64", params, { cancel: false, loading: false });
};

export interface ImageOptimizationItem {
  source: string;
  status: "queued" | "processing" | "ready" | "original" | "failed" | "missing";
  kind?: "static" | "animated" | "video" | "original";
  stage?: "download" | "waiting_encode" | "encode" | "waiting_upload" | "upload";
  started_at?: number;
  elapsed_seconds?: number;
  downloaded_bytes?: number;
  total_bytes?: number;
  speed_bps?: number;
  uploaded_files?: number;
  total_files?: number;
  original_bytes?: number;
  optimized_bytes?: number;
  optimized_width?: number;
  saved_bytes?: number;
  message?: string;
}

export const optimizeProductImages = (params: { action: "enqueue" | "status"; urls: string[]; product_id?: string }) =>
  http.post<{ items: ImageOptimizationItem[]; note?: string }>("/admin/upload/image/optimize", params, {
    cancel: false,
    loading: false
  });

// 通过图片URL转WebP并重新上传
export const convertImageUrlToWebp = (params: { image_url: string }) => {
  return http.post<Upload.ResFileUrl>("/admin/upload/image/convert-url", params, { cancel: false });
};

// 视频上传
export const uploadVideo = (params: FormData) => {
  return http.post<Upload.ResFileUrl>("/admin/upload/video", params, { cancel: false });
};

// 删除文件
export const deleteFile = (params: { file_name: string }) => {
  return http.delete<Upload.ResFileUrl>("/admin/upload/file", params);
};
