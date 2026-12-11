import http from "@/api";

// 蜜罐规则接口类型定义
export interface CloakRule {
  id: number;
  name: string;
  target_regions: string[];
  mode: "cloak" | "green" | "open" | "audit";
  google_detection_mode: "DEFAULT" | "GOOGLE_STRICT" | "GOOGLE_LENIENT";
  spider_whitelist: string[];
  block_pc: number;
  block_proxy: number;
  block_empty_referer: number;
  blocked_keywords: string[];
  allowed_referers: string[];
  allowed_countries: string[];
  blocked_countries: string[];
  allowed_organizations: string[];
  blocked_organizations: string[];
  allowed_timezones: string[];
  description?: string;
  em_visit_limit?: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface CloakRuleListParams {
  page?: number;
  size?: number;
  name?: string;
  mode?: string;
  is_active?: number;
}

export interface CloakRuleFormData {
  id?: number;
  name: string;
  target_regions: string[];
  mode: "cloak" | "green" | "open" | "audit";
  google_detection_mode: "DEFAULT" | "GOOGLE_STRICT" | "GOOGLE_LENIENT";
  spider_whitelist: string[];
  block_pc: number;
  block_proxy: number;
  block_empty_referer: number;
  blocked_keywords: string[];
  allowed_referers: string[];
  allowed_countries: string[];
  blocked_countries: string[];
  allowed_organizations: string[];
  blocked_organizations: string[];
  allowed_timezones: string[];
  description?: string;
  em_visit_limit?: number;
  is_active: number;
}

// 蜜罐规则API
export const cloakRuleApi = {
  // 获取蜜罐规则列表
  getCloakRules: (params: CloakRuleListParams) => {
    return http.get("/admin/cloak-rules", params);
  },

  // 获取单个蜜罐规则
  getCloakRule: (id: number) => {
    return http.get(`/admin/cloak-rules/${id}`);
  },

  // 创建蜜罐规则
  createCloakRule: (data: CloakRuleFormData) => {
    return http.post("/admin/cloak-rules", data);
  },

  // 更新蜜罐规则
  updateCloakRule: (id: number, data: CloakRuleFormData) => {
    return http.put(`/admin/cloak-rules/${id}`, data);
  },

  // 删除蜜罐规则
  deleteCloakRule: (id: number) => {
    return http.delete(`/admin/cloak-rules/${id}`);
  },

  // 获取商品关联的蜜罐规则
  getProductCloakRule: (productId: string) => {
    return http.get(`/admin/products/${productId}/cloak-rule`);
  },

  // 设置商品蜜罐规则
  setProductCloakRule: (data: { product_id: string; cloak_rule_id: number }) => {
    return http.post("/admin/products/cloak-rule", data);
  }
};
