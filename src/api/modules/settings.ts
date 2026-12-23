import { PORT1 } from "@/api/config/servicePort";
import http from "@/api";

// 网站设置数据结构
export interface WebsiteSetting {
  value: any;
  description: string;
  type: string;
}

export interface WebsiteSettings {
  [key: string]: WebsiteSetting;
}

// 单个设置数据结构
export interface Setting {
  key: string;
  value: any;
  description: string;
  type: string;
}

// JS 校验门槛设置数据结构
export interface JsGateSettings {
  enabled: boolean;
  default_enabled: boolean;
  source: "database" | "config";
  pow_bits_min: number;
  pow_bits_max: number;
  cookie_ttl: number;
}

// Shopify CDN 图床设置数据结构
export interface ShopifyCdnSettings {
  enabled: boolean;
  shop_domain: string;
  api_version: string;
  enable_webp: boolean;
  webp_quality: number;
  has_token: boolean;
  token_masked: string;
  source: "database" | "env";
  ready: boolean;
}

export interface ShopifyCdnUpdatePayload {
  enabled: boolean;
  shop_domain: string;
  access_token?: string;
  api_version?: string;
  enable_webp?: boolean;
  webp_quality?: number;
}

export interface ShopifyCdnTestResult {
  connected: boolean;
  shop_name: string;
  myshopify_domain: string;
  primary_url: string;
  has_write_files: boolean;
  scopes: string[];
}

// 获取网站设置
export const getWebsiteSettingsApi = () => {
  return http.get<WebsiteSettings>(PORT1 + `/settings/website`);
};

// 更新网站设置
export const updateWebsiteSettingsApi = (data: Record<string, any>) => {
  return http.put(PORT1 + `/settings/website`, data);
};

// 获取单个设置
export const getSettingApi = (key: string) => {
  return http.get<Setting>(PORT1 + `/settings/${key}`);
};

// 更新单个设置
export const updateSettingApi = (key: string, data: { value: any }) => {
  return http.put(PORT1 + `/settings/${key}`, data);
};

// 重置网站设置为默认值
export const resetWebsiteSettingsApi = () => {
  return http.post(PORT1 + `/settings/reset`);
};

// 获取 JS 校验门槛设置
export const getJsGateSettingsApi = () => {
  return http.get<JsGateSettings>(PORT1 + `/settings/js-gate`);
};

// 更新 JS 校验门槛设置
export const updateJsGateSettingsApi = (enabled: boolean) => {
  return http.put<JsGateSettings>(PORT1 + `/settings/js-gate`, { enabled });
};

// 获取 Shopify CDN 图床设置
export const getShopifyCdnSettingsApi = () => {
  return http.get<ShopifyCdnSettings>(PORT1 + `/settings/shopify-cdn`);
};

// 更新 Shopify CDN 图床设置
export const updateShopifyCdnSettingsApi = (data: ShopifyCdnUpdatePayload) => {
  return http.put<ShopifyCdnSettings>(PORT1 + `/settings/shopify-cdn`, data);
};

// 测试 Shopify CDN 连接
export const testShopifyCdnSettingsApi = (data: { shop_domain?: string; access_token?: string; api_version?: string }) => {
  return http.post<ShopifyCdnTestResult>(PORT1 + `/settings/shopify-cdn/test`, data);
};

// 上传网站Logo
export const uploadLogoApi = (file: File) => {
  const formData = new FormData();
  formData.append("logo", file);
  return http.post(PORT1 + `/settings/upload-logo`, formData, {
    headers: {
      "Content-Type": "multipart/form-data"
    }
  });
};
