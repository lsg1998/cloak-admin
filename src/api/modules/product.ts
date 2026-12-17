import http from "@/api";

// 商品管理接口
export interface Product {
  id: string;
  custom_path?: string | null;
  fake_action?: "honeypot" | "redirect";
  fake_redirect_url?: string | null;
  spu_id: string;
  title: string;
  sell_price?: number;
  origin_price?: number;
  discount?: number;
  image_urls?: string[];
  rich_text_content?: string;
  specification_list?: any[];
  variants?: any[];
  status: "active" | "inactive" | "draft" | "deleted";
  product_type?: "original" | "fake";
  b_page_product_id?: string; // 保留兼容性（旧格式）
  linked_original_ids?: string[]; // 新增：关联的正品ID数组
  country?: string;
  /**
   * 蜜罐页模板（蜜罐判定为非目标流量时展示）
   * 留空 = 按商品ID自动分配，保持多商品页面风格差异化
   * 可选：classic / cloak-minimal / cloak-shop / cloak-magazine / cloak-tech / cloak-dawn / cloak-storefront / cloak-technologies
   */
  cloak_template?: string;
  company_name?: string;
  company_tagline?: string;
  company_address?: string;
  company_email?: string;
  company_phone?: string;
  all_rights_reserved?: string;
  cloak_rule_id?: number;
  cloak_rule_name?: string;
  cloak_rule_mode?: string;
  pixel_config?: PixelConfig;
  pixel_enabled?: boolean;
  /** 正品页是否输出像素，默认 true */
  original_pixel_enabled?: boolean;
  recommendation_count?: number; // 推荐产品数量
  created_at: string;
  updated_at: string;
}

export interface PixelConfig {
  google_ads?: {
    conversion_id: string;
    conversion_label: string;
    enabled: boolean;
  };
  facebook?: {
    pixel_id: string;
    enabled: boolean;
  };
  tiktok?: {
    pixel_id: string;
    enabled: boolean;
  };
  custom?: {
    name: string;
    code: string;
    enabled: boolean;
  }[];
}

export interface ProductListParams {
  page?: number;
  size?: number;
  title?: string;
  product_id?: string;
  status?: string;
  product_type?: string;
  category_id?: string;
  country?: string;
}

export interface ProductListResponse {
  list: Product[];
  total: number;
  page: number;
  size: number;
}

export interface CreateProductParams {
  custom_path?: string | null;
  fake_action?: "honeypot" | "redirect";
  fake_redirect_url?: string | null;
  spu_id?: string;
  title: string;
  sell_price?: number;
  origin_price?: number;
  discount?: number;
  image_urls?: string[];
  rich_text_content?: string;
  specification_list?: any[];
  variants?: any[];
  status?: string;
  product_type?: "original" | "fake";
  b_page_product_id?: string;
  country?: string;
  /**
   * 蜜罐页模板（蜜罐判定为非目标流量时展示）
   * 留空 = 按商品ID自动分配，保持多商品页面风格差异化
   * 可选：classic / cloak-minimal / cloak-shop / cloak-magazine / cloak-tech / cloak-dawn / cloak-storefront / cloak-technologies
   */
  cloak_template?: string;
  company_name?: string;
  company_tagline?: string;
  company_address?: string;
  company_email?: string;
  company_phone?: string;
  all_rights_reserved?: string;
  cloak_rule_id?: number;
  pixel_config?: PixelConfig;
  pixel_enabled?: boolean;
  original_pixel_enabled?: boolean | number;
}

export interface UpdateProductParams {
  custom_path?: string | null;
  fake_action?: "honeypot" | "redirect";
  fake_redirect_url?: string | null;
  spu_id?: string;
  title?: string;
  sell_price?: number;
  origin_price?: number;
  discount?: number;
  image_urls?: string[];
  rich_text_content?: string;
  specification_list?: any[];
  variants?: any[];
  status?: string;
  product_type?: "original" | "fake";
  b_page_product_id?: string;
  country?: string;
  /**
   * 蜜罐页模板（蜜罐判定为非目标流量时展示）
   * 留空 = 按商品ID自动分配，保持多商品页面风格差异化
   * 可选：classic / cloak-minimal / cloak-shop / cloak-magazine / cloak-tech / cloak-dawn / cloak-storefront / cloak-technologies
   */
  cloak_template?: string;
  company_name?: string;
  company_tagline?: string;
  company_address?: string;
  company_email?: string;
  company_phone?: string;
  all_rights_reserved?: string;
  cloak_rule_id?: number;
  pixel_config?: PixelConfig;
  pixel_enabled?: boolean;
  original_pixel_enabled?: boolean | number;
}

// 获取商品列表
export const getProductListApi = (params: ProductListParams) => {
  // 手动构建查询字符串，确保参数正确传递
  const searchParams = new URLSearchParams();

  if (params.page) searchParams.append("page", params.page.toString());
  if (params.size) searchParams.append("size", params.size.toString());
  if (params.title) searchParams.append("title", params.title);
  if (params.product_id) searchParams.append("product_id", params.product_id);
  if (params.status) searchParams.append("status", params.status);
  if (params.product_type) searchParams.append("product_type", params.product_type);
  if (params.category_id) searchParams.append("category_id", params.category_id);
  if (params.country) searchParams.append("country", params.country);

  const queryString = searchParams.toString();
  const url = queryString ? `/admin/products?${queryString}` : "/admin/products";

  return http.get<ProductListResponse>(url);
};

// 获取商品详情
export const getProductApi = (id: string) => {
  return http.get<Product>(`/admin/products/${id}`);
};

// 创建商品
export const createProductApi = (data: CreateProductParams) => {
  return http.post("/admin/products", data);
};

// 从粘贴的 HTMall SPU 响应导入一个国家/语言商品记录
export const importPastedProductApi = (product: Record<string, any>) => {
  return http.post<{ id: string; spu_id: string; sku_count: number }>("/admin/products/import-pasted", { product });
};

// 更新商品
export const updateProductApi = (id: string, data: UpdateProductParams) => {
  return http.put(`/admin/products/${id}`, data);
};

// 删除商品
export const deleteProductApi = (id: string) => {
  return http.delete(`/admin/products/${id}`);
};

// 复制商品
export const copyProductApi = (id: string) => {
  return http.post(`/admin/products/${id}/copy`);
};

// 获取正品商品列表（供蜜罐选择）
export const getOriginalProductsApi = (search?: string) => {
  const params = search ? { search } : {};
  return http.get<Product[]>("/admin/products/original/list", params);
};

// 更新商品像素配置
export const updateProductPixelConfigApi = (id: string, pixelConfig: PixelConfig, pixelEnabled: boolean) => {
  return http.put(`/admin/products/${id}/pixel`, {
    pixel_config: pixelConfig,
    pixel_enabled: pixelEnabled
  });
};

// 只更新正品页像素开关
export const updateOriginalPixelEnabledApi = (id: string, enabled: boolean) => {
  return http.put(`/admin/products/${id}/original-pixel`, {
    original_pixel_enabled: enabled
  });
};

// 只更新商品蜜罐规则
export const updateProductCloakRuleApi = (id: string, cloakRuleId: string | null) => {
  const data = {
    cloak_rule_id: cloakRuleId
  };
  console.log("发送蜜罐规则更新请求:", { id, data });
  return http.put(`/admin/products/${id}/cloak-rule`, data);
};

// 只更新商品蜜罐关联（支持多个正品）
export const updateProductFakeLinkApi = (id: string, originalProductIds: string[] | string | null) => {
  // 兼容旧格式和新格式
  let data: any;

  if (originalProductIds === null || originalProductIds === undefined) {
    // 取消关联
    data = { original_product_ids: [] };
  } else if (Array.isArray(originalProductIds)) {
    // 新格式：数组
    data = { original_product_ids: originalProductIds };
  } else {
    // 旧格式：单个ID，转换为数组
    data = { original_product_ids: [originalProductIds] };
  }

  console.log("发送蜜罐关联更新请求:", { id, data });
  return http.put(`/admin/products/${id}/fake-link`, data);
};

// 【产品端指派】给某个正品指派它使用的蜜罐（小蜜罐库，可复用同一条蜜罐）
// fakeProductId 传 null 表示取消该正品的蜜罐关联
export const assignFakeToOriginalApi = (originalId: string, fakeProductId: string | null) => {
  return http.put(`/admin/products/${originalId}/assign-fake`, {
    fake_product_id: fakeProductId
  });
};

// 【批量指派】给多个正品统一绑定/解绑同一条蜜罐；fakeProductId 传 null 为批量解绑
export const batchAssignFakeToOriginalsApi = (originalIds: string[], fakeProductId: string | null) => {
  return http.post(`/admin/products/batch-assign-fake`, {
    original_ids: originalIds,
    fake_product_id: fakeProductId
  });
};

// 获取商品像素配置
export const getProductPixelConfigApi = (id: string) => {
  return http.get<{ pixel_config: PixelConfig; pixel_enabled: boolean }>(`/admin/products/${id}/pixel`);
};

// 获取商品国家统计
export interface CountryStats {
  stats: { country: string; count: number }[];
  total: number;
}

export const getProductCountryStatsApi = () => {
  return http.get<CountryStats>("/admin/products/country-stats");
};

// ==================== 产品推荐相关接口 ====================

// 推荐产品信息
export interface RecommendedProduct {
  id: string;
  title: string;
  sell_price: number;
  origin_price?: number;
  image_url: string;
  image_urls: string[];
  country: string;
  sort_order: number;
}

// 获取产品的推荐列表
export const getProductRecommendationsApi = (productId: string) => {
  return http.get<RecommendedProduct[]>(`/admin/products/${productId}/recommendations`);
};

// 保存产品的推荐关系
export const saveProductRecommendationsApi = (productId: string, recommendedIds: string[]) => {
  return http.post(`/admin/products/${productId}/recommendations`, {
    recommended_product_ids: recommendedIds
  });
};

// 获取可推荐的产品列表（相同国家）
export interface AvailableRecommendationsParams {
  page?: number;
  size?: number;
  title?: string; // 搜索关键词
}

export interface AvailableProduct {
  id: string;
  title: string;
  sell_price: number;
  origin_price?: number;
  image_urls: string[];
  country: string;
  is_recommended: boolean;
}

export interface AvailableRecommendationsResponse {
  list: AvailableProduct[];
  total: number;
  country: string; // 当前产品的国家
}

export const getAvailableRecommendationsApi = (productId: string, params: AvailableRecommendationsParams) => {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.append("page", params.page.toString());
  if (params.size) searchParams.append("size", params.size.toString());
  if (params.title) searchParams.append("title", params.title);

  const queryString = searchParams.toString();
  const url = queryString
    ? `/admin/products/${productId}/available-recommendations?${queryString}`
    : `/admin/products/${productId}/available-recommendations`;

  return http.get<AvailableRecommendationsResponse>(url);
};
