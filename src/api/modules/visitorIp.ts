import http from "@/api";

// 访客IP接口类型定义
export interface VisitorIp {
  id: number;
  ip_address: string;
  product_id?: string;
  access_address?: string;
  em_param?: string;
  product_type?: "original" | "fake";
  cloak_reason?: string;
  ip_check_status?: "clean" | "risk" | "failed" | null;
  ip_check_reason?: string | null;
  ip_checked_at?: string | null;
  ip_check_flags?: string | Record<string, boolean> | null;
  hostname?: string;
  city?: string;
  region?: string;
  region_code?: string;
  country?: string;
  country_name?: string;
  country_code?: string;
  continent?: string;
  continent_code?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  organization?: string;
  asn?: string;
  as_name?: string;
  as_domain?: string;
  as_type?: string;
  asn_route?: string;
  company_name?: string;
  company_domain?: string;
  company_type?: string;
  postal_code?: string;
  timezone?: string;
  is_anonymous?: boolean;
  is_anycast?: boolean;
  is_hosting?: boolean;
  is_mobile?: boolean;
  is_satellite?: boolean;
  is_place?: boolean | null;
  privacy_res_proxy?: boolean | null;
  privacy_vpn?: boolean;
  privacy_proxy?: boolean;
  privacy_tor?: boolean;
  privacy_relay?: boolean;
  privacy_hosting?: boolean;
  privacy_service?: string;
  abuse_address?: string;
  abuse_country?: string;
  abuse_email?: string;
  abuse_name?: string;
  abuse_network?: string;
  abuse_phone?: string;
  carrier_name?: string;
  carrier_mcc?: string;
  carrier_mnc?: string;
  domains_total?: number;
  user_agent?: string;
  referer?: string;
  fp_visitor_id?: string;
  fp_event_id?: string;
  fp_bot?: string;
  fp_bot_type?: string;
  fp_suspect_score?: number | null;
  fp_vpn?: number | null;
  fp_proxy?: number | null;
  fp_incognito?: number | null;
  fp_tampering?: number | null;
  fp_vm?: number | null;
  fp_emulator?: number | null;
  fp_confidence?: number | null;
  fp_browser?: string;
  fp_os?: string;
  fp_device?: string;
  visit_count: number;
  first_visit: string;
  last_visit: string;
  created_at: string;
  updated_at: string;
  recommend_data?: {
    [productId: string]: {
      show: boolean;
      show_time?: number;
      clicks: string[];
    };
  };
  /**
   * 最近一次打开页面时的请求头和评分，存在 Redis，7 天后过期。
   */
  request_headers?: {
    saved_at?: string;
    is_page?: boolean;
    https?: boolean;
    protocol?: string;
    score?: number;
    signals?: string[];
    client?: {
      browser?: string;
      major?: number;
      os?: string;
      mobile?: boolean;
      webview?: boolean;
    };
    cf_edge?: {
      verified?: boolean;
      proto?: string;
      origin_protocol?: string;
      tls_ver?: string;
      tls_cipher?: string;
      tls_hello_len?: string;
      tls_ext_sha1?: string;
      asn?: string;
      as_org?: string;
      timezone?: string;
    };
    headers?: Record<string, string>;
  } | null;
  /**
   * 分类落地页"商品卡点击"记录（存于 Redis，主表无此字段，由接口补齐）
   * status: none=未点击 / passed=正常跳转商品页 / blocked=触发防护重定向至首页 / mixed=两者兼有
   */
  card_click?: {
    count: number;
    to_product: number;
    to_home: number;
    label: string;
    status: "none" | "passed" | "blocked" | "mixed";
    first_at?: string;
    last_at?: string;
    last_page?: string;
    last_page_id?: string | number;
    last_index?: number | null;
    last_product?: string;
    last_result?: "product" | "home";
  } | null;
}

export interface VisitorIpListParams {
  page?: number;
  size?: number;
  ip?: string;
  timeRange?: string;
  visitorType?: string;
  productId?: string;
  emParam?: string;
  country?: string; // 国家代码筛选
  referer?: string; // 来源页面筛选
}

export interface IpStatistics {
  totalIps: number;
  todayIps: number;
  totalBots: number;
  totalProxies: number;
  genuineCount: number;
  fakeCount: number;
  productTypeStats: Array<{
    product_type: string;
    count: number;
    percentage: number;
  }>;
  sourceStats: Array<{
    source: string;
    count: number;
  }>;
  deviceStats: Array<{
    device: string;
    count: number;
  }>;
}

// 访客IP API
export const visitorIpApi = {
  // 获取访客IP列表
  getVisitorIps: (params: VisitorIpListParams) => {
    return http.get("/admin/statistics/visitor-ips", params);
  },

  // 获取单个访客IP详情
  getVisitorIp: (ip: string) => {
    return http.get("/admin/statistics/visitor-ips/detail", { ip });
  },

  // 点开详情才拉 OSS 里的完整识别结果
  getFpEvent: (eventId: string) => {
    return http.get("/admin/statistics/fp-event", { event_id: eventId });
  },

  // 获取IP统计信息
  getIpStatistics: (params?: { timeRange?: string }) => {
    // 统计数据可能需要扫描较多历史访客，不阻塞访客列表的全屏加载状态。
    return http.get("/admin/statistics/visitor-ips-stats", params, { loading: false });
  },

  // 删除访客IP记录
  deleteVisitorIp: (ip: string) => {
    return http.delete("/admin/statistics/visitor-ips/delete", { ip });
  },

  // 同步用户行为数据
  syncBehaviorData: () => {
    return http.post("/admin/statistics/sync-behavior-data");
  },

  // 清空所有IP缓存
  clearAllIpCache: () => {
    return http.post("/admin/statistics/visitor-ips/clear-cache");
  },

  // 重新识别单个IP
  refreshIpInfo: (ip: string) => {
    return http.post<{ status: "clean" | "risk" | "failed"; reason: string }>("/admin/statistics/visitor-ips/refresh", { ip });
  },

  // 导出访客 UA / 请求头明细（JSON）：按列表筛选条件取第 start~end 条
  exportVisitorIpsJson: (params: Record<string, string | number>) => {
    return http.get<{ meta: Record<string, any>; items: Record<string, any>[] }>(
      "/admin/statistics/visitor-ips/export-json",
      params,
      { loading: false }
    );
  }
};

/**
 * 导出访客IP（按国家分组）
 * 直接下载文件，返回文件下载URL
 * @param days 最近几天，默认7天
 */
export const exportVisitorIPsUrl = (days: number = 7) => {
  // 获取API基础URL
  const baseURL = import.meta.env.VITE_API_URL || "";
  return `${baseURL}/admin/statistics/visitor-ips/export?days=${days}`;
};
