<template>
  <div class="visitor-ip-list">
    <!-- 搜索表单 -->
    <el-card class="search-card" shadow="never">
      <el-form :model="searchForm" :inline="true" class="search-form">
        <el-form-item label="IP地址">
          <el-input
            v-model="searchForm.ip"
            placeholder="请输入IP地址"
            clearable
            style="width: 200px"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="时间筛选">
          <el-select v-model="searchForm.timeRange" placeholder="请选择时间范围" style="width: 150px">
            <el-option label="当天" value="today" />
            <el-option label="昨天" value="yesterday" />
            <el-option label="本周" value="week" />
            <el-option label="本月" value="month" />
            <el-option label="全部" value="all" />
          </el-select>
        </el-form-item>
        <el-form-item label="访客类型">
          <el-select v-model="searchForm.visitorType" placeholder="请选择类型" clearable style="width: 150px">
            <el-option label="访客" value="visitor" />
            <el-option label="爬虫" value="bot" />
            <el-option label="代理" value="proxy" />
          </el-select>
        </el-form-item>
        <el-form-item label="商品筛选">
          <el-input
            v-model="selectedProductName"
            placeholder="点击选择商品"
            readonly
            style="width: 200px"
            @click="productDialogVisible = true"
          >
            <template #suffix>
              <el-icon v-if="searchForm.productId" @click.stop="clearProduct" style="cursor: pointer"><Close /></el-icon>
              <el-icon v-else><Search /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        <el-form-item label="推广参数">
          <el-input
            v-model="searchForm.emParam"
            placeholder="请输入em参数"
            clearable
            style="width: 200px"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="来源页面">
          <el-input
            v-model="searchForm.referer"
            placeholder="如 telefonlab.com 或完整URL"
            clearable
            style="width: 220px"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="国家">
          <el-select v-model="searchForm.country" placeholder="请选择国家" clearable style="width: 150px">
            <el-option v-for="c in countryOptions" :key="c.value" :label="c.label" :value="c.value" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
          <el-button type="warning" @click="handleClearAllCache" :loading="clearCacheLoading">
            <el-icon><Delete /></el-icon>
            一键清空缓存
          </el-button>
          <!-- 一键同步轨迹 - 暂时隐藏 -->
          <!-- <el-button type="success" @click="handleSyncBehaviorData" :loading="syncLoading">
            <el-icon><Connection /></el-icon>
            一键同步轨迹
          </el-button> -->
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 统计信息卡片 -->
    <div class="statistics-title">
      <h3>统计数据（{{ getTimeRangeLabel() }}）</h3>
    </div>
    <el-row :gutter="20" class="statistics-cards">
      <el-col :span="4">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ statistics.totalIps }}</div>
            <div class="stat-label">总IP数</div>
          </div>
          <div class="stat-icon">
            <el-icon><Monitor /></el-icon>
          </div>
        </el-card>
      </el-col>
      <el-col :span="4">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ statistics.todayIps }}</div>
            <div class="stat-label">今日新增</div>
          </div>
          <div class="stat-icon">
            <el-icon><TrendCharts /></el-icon>
          </div>
        </el-card>
      </el-col>
      <el-col :span="4">
        <el-card class="stat-card genuine">
          <div class="stat-content">
            <div class="stat-value">{{ statistics.genuineCount }}</div>
            <div class="stat-label">访问正品</div>
          </div>
          <div class="stat-icon">
            <el-icon><Checked /></el-icon>
          </div>
        </el-card>
      </el-col>
      <el-col :span="4">
        <el-card class="stat-card fake">
          <div class="stat-content">
            <div class="stat-value">{{ statistics.fakeCount }}</div>
            <div class="stat-label">访问蜜罐</div>
          </div>
          <div class="stat-icon">
            <el-icon><Warning /></el-icon>
          </div>
        </el-card>
      </el-col>
      <el-col :span="4">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ statistics.totalBots }}</div>
            <div class="stat-label">访问爬虫</div>
          </div>
          <div class="stat-icon">
            <el-icon><Warning /></el-icon>
          </div>
        </el-card>
      </el-col>
      <el-col :span="4">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ statistics.totalProxies }}</div>
            <div class="stat-label">访问代理</div>
          </div>
          <div class="stat-icon">
            <el-icon><Connection /></el-icon>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 来源统计和设备统计卡片 -->
    <el-row :gutter="20" class="statistics-cards" style="margin-top: 20px">
      <el-col :span="12">
        <el-card class="source-stats-card">
          <div class="card-header">
            <h3>访问来源统计</h3>
          </div>
          <div class="source-stats-list">
            <div v-for="item in statistics.sourceStats" :key="item.source" class="source-item">
              <div class="source-name">
                <el-tag :type="getSourceTagType(item.source)" size="default">
                  {{ item.source }}
                </el-tag>
              </div>
              <div class="source-count">
                <span class="count-value">{{ item.count }}</span>
                <span class="count-label">次</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card class="source-stats-card">
          <div class="card-header">
            <h3>设备统计</h3>
          </div>
          <div class="source-stats-list">
            <div v-for="item in statistics.deviceStats" :key="item.device" class="source-item">
              <div class="source-name">
                <el-tag type="info" size="default">
                  {{ item.device }}
                </el-tag>
              </div>
              <div class="source-count">
                <span class="count-value">{{ item.count }}</span>
                <span class="count-label">次</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 操作按钮 -->
    <el-card class="table-card" shadow="never">
      <div class="table-header">
        <div class="table-title">访客IP列表</div>
        <div class="table-actions">
          <el-button type="primary" @click="showExportDialog" :loading="exportIPLoading">
            <el-icon><Download /></el-icon>
            导出IP
          </el-button>
          <el-button type="primary" plain @click="showUaExportDialog">
            <el-icon><Download /></el-icon>
            导出UA/请求头
          </el-button>
          <el-button @click="loadStatistics">
            <el-icon><Refresh /></el-icon>
            刷新统计
          </el-button>
        </div>
      </div>

      <!-- IP列表 -->
      <div v-loading="loading" class="ip-list">
        <div
          v-for="(row, index) in tableData"
          :key="row.id"
          class="ip-item"
          :class="{ 'last-item': index === tableData.length - 1 }"
        >
          <div class="ip-header">
            <div class="ip-address">{{ row.ip_address }}</div>
            <div class="ip-actions">
              <el-button type="success" size="small" @click="handleRefreshIp(row)">
                <el-icon><RefreshRight /></el-icon>
                重新识别
              </el-button>
              <el-button type="primary" size="small" @click="handleView(row)">查看</el-button>
              <!-- <el-button type="danger" size="small" @click="handleDelete(row)">删除</el-button> -->
            </div>
          </div>

          <div class="ip-content">
            <div class="ip-section">
              <div class="section-title">地理位置</div>
              <div class="address-info">
                <div class="address-line">
                  <span class="label">城市:</span>
                  <span class="value">{{ row.city || "-" }}</span>
                </div>
                <div class="address-line">
                  <span class="label">地区:</span>
                  <span class="value">
                    {{ row.region || "-" }}
                    <el-tag v-if="row.region_code" size="small" type="info" style="margin-left: 4px">
                      {{ row.region_code }}
                    </el-tag>
                  </span>
                </div>
                <div class="address-line">
                  <span class="label">国家:</span>
                  <span class="value">
                    {{ row.country_name || row.country || "-" }}
                    <el-tag v-if="row.country_code || row.country" size="small" type="info" style="margin-left: 4px">
                      {{ row.country_code || row.country }}
                    </el-tag>
                  </span>
                </div>
                <div class="address-line" v-if="row.continent">
                  <span class="label">大洲:</span>
                  <span class="value">
                    {{ row.continent }}
                    <el-tag v-if="row.continent_code" size="small" type="info" style="margin-left: 4px">
                      {{ row.continent_code }}
                    </el-tag>
                  </span>
                </div>
                <div class="address-line" v-if="row.postal_code">
                  <span class="label">邮编:</span>
                  <span class="value">{{ row.postal_code }}</span>
                </div>
                <div class="address-line" v-if="row.timezone">
                  <span class="label">时区:</span>
                  <span class="value">{{ row.timezone }}</span>
                </div>
                <div class="address-line" v-if="row.latitude && row.longitude">
                  <span class="label">坐标:</span>
                  <span class="value">{{ row.latitude }}, {{ row.longitude }}</span>
                </div>
                <div class="address-line" v-else-if="row.location">
                  <span class="label">坐标:</span>
                  <span class="value">{{ row.location }}</span>
                </div>
                <div class="address-line">
                  <span class="label">首次访问:</span>
                  <span class="value">{{ formatDate(row.first_visit) }}</span>
                </div>
                <div class="address-line">
                  <span class="label">最后访问:</span>
                  <span class="value">{{ formatDate(row.last_visit) }}</span>
                </div>
                <div class="address-line">
                  <span class="label">访问次数:</span>
                  <el-tag type="info" size="small">{{ row.visit_count }}</el-tag>
                </div>
              </div>
            </div>

            <div class="ip-section">
              <div class="section-title">网络与组织</div>
              <div class="organization-info">
                <div class="org-line">
                  <span class="label">主机名:</span>
                  <span class="value" :title="row.hostname || '-'">{{ row.hostname || "-" }}</span>
                </div>
                <div class="org-line">
                  <span class="label">ASN号码:</span>
                  <span class="value">{{ row.asn || "-" }}</span>
                </div>
                <div class="org-line">
                  <span class="label">AS组织名称:</span>
                  <span class="value" :title="row.as_name || '-'">{{ row.as_name || "-" }}</span>
                </div>
                <div class="org-line">
                  <span class="label">AS域名:</span>
                  <span class="value">{{ row.as_domain || "-" }}</span>
                </div>
                <div class="org-line">
                  <span class="label">AS类型:</span>
                  <span class="value">
                    <el-tag v-if="row.as_type" size="small" type="primary">{{ row.as_type }}</el-tag>
                    <span v-else>-</span>
                  </span>
                </div>
                <div class="org-line" v-if="row.organization && row.organization !== row.asn + ' ' + row.as_name">
                  <span class="label">组织信息:</span>
                  <span class="value" :title="row.organization">{{ row.organization }}</span>
                </div>
                <div class="org-tags">
                  <el-tag v-if="isProxy(row)" size="small" type="info">代理</el-tag>
                  <el-tag v-if="isDataCenter(row)" size="small" type="warning">机房</el-tag>
                </div>
              </div>
            </div>

            <div class="ip-section">
              <div class="section-title">访问信息</div>
              <div class="basic-type">
                <div class="type-line">
                  <span class="label">访问类型:</span>
                  <el-tag :type="getTypeColor(row)" size="small">{{ getTypeName(row) }}</el-tag>
                </div>
                <div class="type-line">
                  <span class="label">设备:</span>
                  <span class="value">{{ getDeviceInfo(row) || "-" }}</span>
                </div>
                <div class="type-line">
                  <span class="label">系统:</span>
                  <span class="value">{{ getSystemInfo(row) || "-" }}</span>
                </div>
                <div class="type-line">
                  <span class="label">商品ID:</span>
                  <el-tag v-if="row.product_id" size="small" type="success">{{ row.product_id }}</el-tag>
                  <span v-else class="value">-</span>
                </div>
                <div class="type-line">
                  <span class="label">推广参数:</span>
                  <el-tag v-if="row.em_param" size="small" type="warning">{{ row.em_param }}</el-tag>
                  <span v-else class="value">-</span>
                </div>
                <div class="type-line">
                  <span class="label">产品类型:</span>
                  <el-tag v-if="row.product_type" size="small" :type="getProductTypeColor(row.product_type)">
                    {{ getProductTypeLabel(row.product_type) }}
                  </el-tag>
                  <span v-else class="value">-</span>
                </div>
                <div class="type-line" v-if="row.cloak_reason">
                  <span class="label">判断原因:</span>
                  <el-tag size="small" :type="row.product_type === 'fake' ? 'danger' : 'success'">
                    {{ row.cloak_reason }}
                  </el-tag>
                </div>
                <div class="type-line">
                  <span class="label">商品卡点击:</span>
                  <el-tag
                    v-if="row.card_click && row.card_click.count > 0"
                    size="small"
                    :type="getCardClickColor(row.card_click.status)"
                    :title="cardClickTitle(row.card_click)"
                  >
                    {{ row.card_click.label }}
                  </el-tag>
                  <span v-else class="value">未点击</span>
                </div>
                <div class="type-line">
                  <span class="label">访问页面:</span>
                  <span class="value referer" :title="row.access_address || '-'">
                    {{ row.access_address || "-" }}
                  </span>
                </div>
                <div class="type-line">
                  <span class="label">来源页面:</span>
                  <span class="value referer" :title="row.referer || '-'">
                    {{ row.referer || "-" }}
                  </span>
                </div>
                <div class="type-line">
                  <span class="label">User-Agent:</span>
                  <span class="value referer" :title="row.user_agent || '-'">
                    {{ row.user_agent || "-" }}
                  </span>
                </div>
                <div class="type-line">
                  <span class="label">请求头分:</span>
                  <span v-if="row.request_headers" class="value" :title="headerSignalText(row.request_headers)">
                    {{ row.request_headers.score ?? 0 }}
                    <template v-if="headerSignalText(row.request_headers)">
                      （{{ headerSignalText(row.request_headers) }}）
                    </template>
                  </span>
                  <span v-else class="value">未记录</span>
                </div>
                <div class="type-line">
                  <span class="label">FP访客:</span>
                  <span class="value referer" :title="row.fp_visitor_id || '-'">
                    {{ row.fp_visitor_id || "-" }}
                  </span>
                </div>
                <div class="type-line">
                  <span class="label">FP事件:</span>
                  <span class="value referer" :title="row.fp_event_id || '-'">
                    {{ row.fp_event_id || "-" }}
                  </span>
                </div>
                <div class="type-line">
                  <span class="label">FP分数:</span>
                  <span class="value">{{ row.fp_suspect_score != null ? row.fp_suspect_score : "-" }}</span>
                </div>
                <div class="type-line" v-if="row.fp_bot || row.fp_browser || row.fp_suspect_score != null">
                  <span class="label">识别:</span>
                  <span class="value">
                    <el-tag v-if="row.fp_bot === 'bad'" type="danger" size="small">
                      机器人{{ row.fp_bot_type ? ` · ${row.fp_bot_type}` : "" }}
                    </el-tag>
                    <el-tag v-else-if="row.fp_bot === 'good'" type="info" size="small">
                      好机器人{{ row.fp_bot_type ? ` · ${row.fp_bot_type}` : "" }}
                    </el-tag>
                    <el-tag v-else-if="row.fp_bot === 'not_detected'" type="success" size="small">非机器人</el-tag>
                    <el-tag v-if="row.fp_suspect_score != null" type="info" size="small">可疑 {{ row.fp_suspect_score }}</el-tag>
                    <el-tag v-if="row.fp_vpn == 1" type="danger" size="small">VPN</el-tag>
                    <el-tag v-if="row.fp_proxy == 1" type="warning" size="small">代理</el-tag>
                    <el-tag v-if="row.fp_incognito == 1" type="warning" size="small">无痕</el-tag>
                    <el-tag v-if="row.fp_tampering == 1" type="danger" size="small">篡改</el-tag>
                    <el-tag v-if="row.fp_vm == 1 || row.fp_emulator == 1" type="danger" size="small">虚拟机</el-tag>
                    <span v-if="row.fp_browser">{{ row.fp_browser }}</span>
                    <span v-if="row.fp_os"> / {{ row.fp_os }}</span>
                    <span v-if="row.fp_device"> / {{ row.fp_device }}</span>
                  </span>
                </div>
              </div>
            </div>

            <!-- 推荐产品追踪 -->
            <div class="ip-section" v-if="row.recommend_data && Object.keys(row.recommend_data).length > 0">
              <div class="section-title">📊 推荐追踪</div>
              <div class="recommend-tracking">
                <div v-for="(trackData, productId) in row.recommend_data" :key="productId" class="recommend-track-item">
                  <div class="track-product-id">产品: {{ productId }}</div>
                  <div class="track-info">
                    <el-tag :type="trackData.show ? 'success' : 'info'" size="small">
                      {{ trackData.show ? "✓ 已展示" : "未展示" }}
                    </el-tag>
                    <el-tag v-if="trackData.clicks && trackData.clicks.length > 0" type="warning" size="small">
                      点击: {{ trackData.clicks.length }}
                    </el-tag>
                    <el-tag v-else type="info" size="small">未点击</el-tag>
                  </div>
                  <div v-if="trackData.clicks && trackData.clicks.length > 0" class="track-clicks">
                    <div class="clicked-products">
                      <div v-for="(clickId, idx) in trackData.clicks" :key="idx" class="clicked-product">→ {{ clickId }}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="ip-section">
              <div class="section-title">隐私与网络检测</div>
              <div class="privacy-tags">
                <span v-for="flag in networkFlags" :key="flag.key" class="privacy-item">
                  <span class="privacy-label">{{ flag.label }}：</span>
                  <el-tag
                    :type="
                      networkFlagValue(row, flag.key) == null
                        ? 'info'
                        : networkFlagValue(row, flag.key)
                          ? flag.block
                            ? 'danger'
                            : 'primary'
                          : 'success'
                    "
                    size="small"
                  >
                    {{ networkFlagValue(row, flag.key) == null ? "未检测" : networkFlagValue(row, flag.key) ? "是" : "否" }}
                  </el-tag>
                </span>
                <div class="network-reason">本次IP检测结果：{{ ipCheckLabel(row) }}</div>
                <div class="network-reason">本次检测原因：{{ row.ip_check_reason || "尚未执行重新检测" }}</div>
                <div class="network-reason">检测时间：{{ row.ip_checked_at || "—" }}</div>
                <div class="network-reason">当前风险标记：{{ proxyHits(row) }}</div>
                <div class="network-reason">历史访问判定原因：{{ row.cloak_reason || "未记录" }}</div>
              </div>
            </div>

            <div v-if="isBot(row) || isProxy(row)" class="ip-section">
              <div class="section-title">详细类型</div>
              <div class="detailed-type">
                <div class="type-line">
                  <span class="label">类型:</span>
                  <el-tag :type="getTypeColor(row)" size="small">{{ getTypeName(row) }}</el-tag>
                </div>
                <div class="type-line">
                  <span class="label">名称:</span>
                  <span class="value">{{ getBotName(row) || "-" }}</span>
                </div>
                <div class="type-line">
                  <span class="label">说明:</span>
                  <span class="value">{{ getBotDescription(row) || "-" }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.size"
          :total="pagination.total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 商品选择对话框 -->
    <el-dialog v-model="productDialogVisible" title="选择商品" width="800px" :close-on-click-modal="false">
      <div class="product-select-dialog">
        <el-input
          v-model="productSearchKeyword"
          placeholder="搜索商品标题或ID"
          clearable
          style="margin-bottom: 20px"
          @input="handleProductSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-table
          :data="filteredProductList"
          v-loading="productLoading"
          height="400"
          highlight-current-row
          @row-click="handleProductSelect"
        >
          <el-table-column prop="spu_id" label="商品ID" width="180" />
          <el-table-column prop="title" label="商品标题" show-overflow-tooltip />
          <el-table-column label="操作" width="100" align="center">
            <template #default="scope">
              <el-button type="primary" size="small" @click.stop="handleProductSelect(scope.row)">选择</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination
          v-model:current-page="productPagination.page"
          v-model:page-size="productPagination.size"
          :total="productPagination.total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          style="margin-top: 20px"
          @size-change="loadProducts"
          @current-change="loadProducts"
        />
      </div>
    </el-dialog>

    <!-- 详情对话框 -->
    <el-dialog
      v-model="detailDialogVisible"
      title="访客详情"
      width="1200px"
      class="visitor-detail-dialog"
      :close-on-click-modal="false"
    >
      <div v-if="currentVisitorIp" class="detail-split">
        <div class="detail-pane">
          <div class="pane-title">IP 信息</div>
          <!-- 基础信息 -->
          <div class="detail-section">
            <h4 class="section-title">基础信息</h4>
            <el-descriptions :column="2" border size="default">
              <el-descriptions-item label="IP地址">{{ currentVisitorIp.ip_address }}</el-descriptions-item>
              <el-descriptions-item label="主机名">
                <span v-if="currentVisitorIp.hostname">{{ currentVisitorIp.hostname }}</span>
                <span v-else class="text-gray-400">--</span>
              </el-descriptions-item>
              <el-descriptions-item label="访问次数">
                <el-tag type="info">{{ currentVisitorIp.visit_count }}</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="产品类型">
                <el-tag
                  v-if="currentVisitorIp.product_type"
                  :type="getProductTypeColor(currentVisitorIp.product_type)"
                  size="small"
                >
                  {{ getProductTypeLabel(currentVisitorIp.product_type) }}
                </el-tag>
                <span v-else class="text-gray-400">--</span>
              </el-descriptions-item>
              <el-descriptions-item label="商品卡点击">
                <el-tag
                  v-if="currentVisitorIp.card_click && currentVisitorIp.card_click.count > 0"
                  :type="getCardClickColor(currentVisitorIp.card_click.status)"
                  size="small"
                  :title="cardClickTitle(currentVisitorIp.card_click)"
                >
                  {{ currentVisitorIp.card_click.label }}
                </el-tag>
                <span v-else class="text-gray-400">未点击</span>
              </el-descriptions-item>
              <el-descriptions-item label="最后点击时间">
                <span v-if="currentVisitorIp.card_click && currentVisitorIp.card_click.last_at">
                  {{ currentVisitorIp.card_click.last_at }}
                </span>
                <span v-else class="text-gray-400">--</span>
              </el-descriptions-item>
              <el-descriptions-item label="首次访问">{{ formatDate(currentVisitorIp.first_visit) }}</el-descriptions-item>
              <el-descriptions-item label="最后访问">{{ formatDate(currentVisitorIp.last_visit) }}</el-descriptions-item>
            </el-descriptions>
          </div>

          <!-- 地理位置信息 -->
          <div class="detail-section">
            <h4 class="section-title">地理位置信息</h4>
            <el-descriptions :column="2" border size="default">
              <el-descriptions-item label="城市">
                <span v-if="currentVisitorIp.city">{{ currentVisitorIp.city }}</span>
                <span v-else class="text-gray-400">--</span>
              </el-descriptions-item>
              <el-descriptions-item label="地区">
                <span v-if="currentVisitorIp.region">{{ currentVisitorIp.region }}</span>
                <span v-else class="text-gray-400">--</span>
              </el-descriptions-item>
              <el-descriptions-item label="国家代码">
                <span v-if="currentVisitorIp.country_code">{{ currentVisitorIp.country_code }}</span>
                <span v-else-if="currentVisitorIp.country">{{ currentVisitorIp.country }}</span>
                <span v-else class="text-gray-400">--</span>
              </el-descriptions-item>
              <el-descriptions-item label="大洲">
                <span v-if="currentVisitorIp.continent">
                  {{ currentVisitorIp.continent }} ({{ currentVisitorIp.continent_code }})
                </span>
                <span v-else class="text-gray-400">--</span>
              </el-descriptions-item>
              <el-descriptions-item label="邮编">
                <span v-if="currentVisitorIp.postal_code">{{ currentVisitorIp.postal_code }}</span>
                <span v-else class="text-gray-400">--</span>
              </el-descriptions-item>
              <el-descriptions-item label="时区">
                <span v-if="currentVisitorIp.timezone">{{ currentVisitorIp.timezone }}</span>
                <span v-else class="text-gray-400">--</span>
              </el-descriptions-item>
              <el-descriptions-item label="经纬度" :span="2">
                <span v-if="currentVisitorIp.latitude && currentVisitorIp.longitude">
                  {{ currentVisitorIp.latitude }}, {{ currentVisitorIp.longitude }}
                </span>
                <span v-else-if="currentVisitorIp.location">{{ currentVisitorIp.location }}</span>
                <span v-else class="text-gray-400">--</span>
              </el-descriptions-item>
            </el-descriptions>
          </div>

          <!-- AS (自治系统) 信息 -->
          <div class="detail-section">
            <h4 class="section-title">AS (自治系统) 信息</h4>
            <el-descriptions :column="2" border size="default">
              <el-descriptions-item label="ASN">
                <span v-if="currentVisitorIp.asn">{{ currentVisitorIp.asn }}</span>
                <span v-else class="text-gray-400">--</span>
              </el-descriptions-item>
              <el-descriptions-item label="AS 类型">
                <el-tag v-if="currentVisitorIp.as_type" size="small">{{ currentVisitorIp.as_type }}</el-tag>
                <span v-else class="text-gray-400">--</span>
              </el-descriptions-item>
              <el-descriptions-item label="AS 组织名称" :span="2">
                <span v-if="currentVisitorIp.as_name">{{ currentVisitorIp.as_name }}</span>
                <span v-else-if="currentVisitorIp.organization">{{ currentVisitorIp.organization }}</span>
                <span v-else class="text-gray-400">--</span>
              </el-descriptions-item>
              <el-descriptions-item label="AS 域名" :span="2">
                <span v-if="currentVisitorIp.as_domain">{{ currentVisitorIp.as_domain }}</span>
                <span v-else class="text-gray-400">--</span>
              </el-descriptions-item>
              <el-descriptions-item label="AS 路由" :span="2">
                <span v-if="currentVisitorIp.asn_route">{{ currentVisitorIp.asn_route }}</span>
                <span v-else class="text-gray-400">--</span>
              </el-descriptions-item>
            </el-descriptions>
          </div>

          <div class="detail-section">
            <h4 class="section-title">隐私与网络检测</h4>
            <el-descriptions :column="3" border size="default">
              <el-descriptions-item v-for="flag in networkFlags" :key="flag.key" :label="flag.label">
                <el-tag
                  :type="
                    networkFlagValue(currentVisitorIp, flag.key) == null
                      ? 'info'
                      : networkFlagValue(currentVisitorIp, flag.key)
                        ? flag.block
                          ? 'danger'
                          : 'primary'
                        : 'success'
                  "
                  size="small"
                >
                  {{
                    networkFlagValue(currentVisitorIp, flag.key) == null
                      ? "未检测"
                      : networkFlagValue(currentVisitorIp, flag.key)
                        ? "是"
                        : "否"
                  }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="本次IP检测结果" :span="3">{{ ipCheckLabel(currentVisitorIp) }}</el-descriptions-item>
              <el-descriptions-item label="本次检测原因" :span="3">{{
                currentVisitorIp.ip_check_reason || "尚未执行重新检测"
              }}</el-descriptions-item>
              <el-descriptions-item label="检测时间" :span="3">{{ currentVisitorIp.ip_checked_at || "—" }}</el-descriptions-item>
              <el-descriptions-item label="当前风险标记" :span="3">{{ proxyHits(currentVisitorIp) }}</el-descriptions-item>
              <el-descriptions-item label="历史访问判定原因" :span="3">{{
                currentVisitorIp.cloak_reason || "未记录"
              }}</el-descriptions-item>
            </el-descriptions>
          </div>

          <!-- 公司/运营商信息 -->
          <div v-if="currentVisitorIp.company_name || currentVisitorIp.carrier_name" class="detail-section">
            <h4 class="section-title">公司/运营商信息</h4>
            <el-descriptions :column="2" border size="default">
              <el-descriptions-item v-if="currentVisitorIp.company_name" label="公司名称">
                {{ currentVisitorIp.company_name }}
              </el-descriptions-item>
              <el-descriptions-item v-if="currentVisitorIp.company_domain" label="公司域名">
                {{ currentVisitorIp.company_domain }}
              </el-descriptions-item>
              <el-descriptions-item v-if="currentVisitorIp.company_type" label="公司类型">
                <el-tag size="small">{{ currentVisitorIp.company_type }}</el-tag>
              </el-descriptions-item>
              <el-descriptions-item v-if="currentVisitorIp.carrier_name" label="运营商">
                {{ currentVisitorIp.carrier_name }}
              </el-descriptions-item>
              <el-descriptions-item v-if="currentVisitorIp.carrier_mcc" label="MCC">
                {{ currentVisitorIp.carrier_mcc }}
              </el-descriptions-item>
              <el-descriptions-item v-if="currentVisitorIp.carrier_mnc" label="MNC">
                {{ currentVisitorIp.carrier_mnc }}
              </el-descriptions-item>
            </el-descriptions>
          </div>

          <!-- 滥用举报信息 -->
          <div v-if="currentVisitorIp.abuse_email" class="detail-section">
            <h4 class="section-title">滥用举报联系信息</h4>
            <el-descriptions :column="2" border size="default">
              <el-descriptions-item v-if="currentVisitorIp.abuse_name" label="联系人">
                {{ currentVisitorIp.abuse_name }}
              </el-descriptions-item>
              <el-descriptions-item v-if="currentVisitorIp.abuse_email" label="邮箱">
                <a :href="`mailto:${currentVisitorIp.abuse_email}`">{{ currentVisitorIp.abuse_email }}</a>
              </el-descriptions-item>
              <el-descriptions-item v-if="currentVisitorIp.abuse_phone" label="电话">
                {{ currentVisitorIp.abuse_phone }}
              </el-descriptions-item>
              <el-descriptions-item v-if="currentVisitorIp.abuse_country" label="国家">
                {{ currentVisitorIp.abuse_country }}
              </el-descriptions-item>
              <el-descriptions-item v-if="currentVisitorIp.abuse_address" label="地址" :span="2">
                {{ currentVisitorIp.abuse_address }}
              </el-descriptions-item>
              <el-descriptions-item v-if="currentVisitorIp.abuse_network" label="网络范围" :span="2">
                {{ currentVisitorIp.abuse_network }}
              </el-descriptions-item>
            </el-descriptions>
          </div>

          <!-- 其他信息 -->
          <div v-if="currentVisitorIp.domains_total" class="detail-section">
            <h4 class="section-title">其他信息</h4>
            <el-descriptions :column="2" border size="default">
              <el-descriptions-item label="关联域名总数">
                {{ currentVisitorIp.domains_total }}
              </el-descriptions-item>
            </el-descriptions>
          </div>

          <!-- IP 特征标识 -->
          <div class="detail-section">
            <h4 class="section-title">IP 特征标识</h4>
            <el-descriptions :column="3" border size="default">
              <el-descriptions-item label="匿名 IP">
                <el-tag v-if="currentVisitorIp.is_anonymous" type="danger" size="small">是 (VPN/Proxy)</el-tag>
                <el-tag v-else type="success" size="small">否</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="托管 IP">
                <el-tag v-if="currentVisitorIp.is_hosting" type="warning" size="small">是 (数据中心)</el-tag>
                <el-tag v-else type="success" size="small">否</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="移动网络">
                <el-tag v-if="currentVisitorIp.is_mobile" type="primary" size="small">是</el-tag>
                <el-tag v-else type="info" size="small">否</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="任播 IP">
                <el-tag v-if="currentVisitorIp.is_anycast" type="info" size="small">是</el-tag>
                <el-tag v-else type="info" size="small">否</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="卫星网络">
                <el-tag v-if="currentVisitorIp.is_satellite" type="info" size="small">是</el-tag>
                <el-tag v-else type="info" size="small">否</el-tag>
              </el-descriptions-item>
            </el-descriptions>
          </div>

          <!-- 访问信息 -->
          <div class="detail-section">
            <h4 class="section-title">访问信息</h4>
            <el-descriptions :column="1" border size="default">
              <el-descriptions-item label="访问页面">
                <div v-if="currentVisitorIp.access_address" class="referer-info">
                  <el-link :href="currentVisitorIp.access_address" target="_blank" type="primary" size="small">
                    {{ currentVisitorIp.access_address }}
                  </el-link>
                </div>
                <span v-else class="text-gray-400">--</span>
              </el-descriptions-item>
              <el-descriptions-item label="来源页面">
                <div v-if="currentVisitorIp.referer" class="referer-info">
                  <el-link :href="currentVisitorIp.referer" target="_blank" type="primary" size="small">
                    {{ currentVisitorIp.referer }}
                  </el-link>
                </div>
                <span v-else class="text-gray-400">--</span>
              </el-descriptions-item>
            </el-descriptions>
          </div>

          <div class="detail-section">
            <h4 class="section-title">请求头评分</h4>
            <div v-if="!currentVisitorIp.request_headers" class="text-gray-400">这 7 天内没有记录到请求头</div>
            <el-descriptions v-else :column="2" border size="small">
              <el-descriptions-item label="分数">{{ currentVisitorIp.request_headers.score ?? 0 }}</el-descriptions-item>
              <el-descriptions-item label="记录时间">{{
                currentVisitorIp.request_headers.saved_at || "--"
              }}</el-descriptions-item>
              <el-descriptions-item label="命中信号" :span="2">
                {{ headerSignalText(currentVisitorIp.request_headers) || "无" }}
              </el-descriptions-item>
              <el-descriptions-item label="打开页面">{{
                currentVisitorIp.request_headers.is_page ? "是" : "否"
              }}</el-descriptions-item>
              <el-descriptions-item label="HTTPS">{{
                currentVisitorIp.request_headers.https ? "是" : "否"
              }}</el-descriptions-item>
              <el-descriptions-item label="协议">{{ currentVisitorIp.request_headers.protocol || "--" }}</el-descriptions-item>
              <el-descriptions-item label="解析结果">{{
                headerClientText(currentVisitorIp.request_headers)
              }}</el-descriptions-item>
              <el-descriptions-item v-if="currentVisitorIp.request_headers.cf_edge?.verified" label="CF 边缘 TLS" :span="2">
                <span class="referer-info">{{ cfEdgeSummaryText(currentVisitorIp.request_headers) }}</span>
              </el-descriptions-item>
              <el-descriptions-item
                v-for="item in headerFieldRows(currentVisitorIp.request_headers)"
                :key="item.label"
                :label="item.label"
                :span="2"
              >
                <span class="referer-info">{{ item.value || "--" }}</span>
              </el-descriptions-item>
            </el-descriptions>
          </div>
        </div>

        <div class="detail-pane detail-pane-fp">
          <div class="pane-title">Fingerprint 识别</div>
          <div v-if="fpDetailLoading" class="fp-empty">正在向 Fingerprint 拉取完整结果...</div>
          <div v-else-if="!currentVisitorIp.fp_event_id" class="fp-empty">这次访问没有事件 ID</div>
          <div v-else-if="!fpDetail" class="fp-empty">暂时读不到识别详情</div>
          <div v-else class="fp-full">
            <div class="detail-section">
              <h4 class="section-title">识别摘要</h4>
              <el-descriptions :column="1" border size="small">
                <el-descriptions-item label="访客 ID">{{ fpVisitorId || "--" }}</el-descriptions-item>
                <el-descriptions-item label="事件 ID">{{ fpEventId || "--" }}</el-descriptions-item>
                <el-descriptions-item label="可疑分数">
                  <span v-if="fpScore != null">{{ fpScore }}</span>
                  <span v-else>--</span>
                </el-descriptions-item>
                <el-descriptions-item label="置信度">
                  <span v-if="fpConfidence != null">{{ fpConfidence }}</span>
                  <span v-else>--</span>
                </el-descriptions-item>
                <el-descriptions-item label="机器人">{{ fpBotText || "--" }}</el-descriptions-item>
                <el-descriptions-item label="识别时间">{{ formatFpTime(fpDetail.timestamp) }}</el-descriptions-item>
                <el-descriptions-item label="是否见过">
                  {{ fpIdentification.visitor_found == null ? "--" : fpIdentification.visitor_found ? "是" : "否" }}
                </el-descriptions-item>
                <el-descriptions-item label="回放请求">
                  <el-tag v-if="isFpOn(fpDetail.replayed)" type="danger" size="small">是</el-tag>
                  <el-tag v-else type="success" size="small">否</el-tag>
                </el-descriptions-item>
                <el-descriptions-item label="SDK">
                  {{ fpSdkText || "--" }}
                </el-descriptions-item>
                <el-descriptions-item label="浏览器">{{ fpBrowserLine || "--" }}</el-descriptions-item>
                <el-descriptions-item label="系统 / 设备">{{ fpOsLine || "--" }}</el-descriptions-item>
                <el-descriptions-item label="机型">{{ fpModelLine || "--" }}</el-descriptions-item>
                <el-descriptions-item label="首次见到">{{ formatFpTime(fpIdentification.first_seen_at) }}</el-descriptions-item>
                <el-descriptions-item label="最近见到">{{ formatFpTime(fpIdentification.last_seen_at) }}</el-descriptions-item>
              </el-descriptions>
            </div>

            <div class="detail-section">
              <h4 class="section-title">Smart Signals</h4>
              <el-descriptions :column="1" border size="small">
                <el-descriptions-item v-for="item in fpSignalItems" :key="item.label" :label="item.label">
                  <el-tag :type="item.on ? (item.danger ? 'danger' : 'warning') : 'success'" size="small">
                    {{ item.on ? "是" : "否" }}
                  </el-tag>
                  <span v-if="item.extra" class="fp-extra">{{ item.extra }}</span>
                </el-descriptions-item>
              </el-descriptions>
            </div>

            <div v-if="fpGeo" class="detail-section">
              <h4 class="section-title">Fingerprint IP</h4>
              <el-descriptions :column="1" border size="small">
                <el-descriptions-item label="识别 IP">{{ fpDetail.ip_address || fpGeo.address || "--" }}</el-descriptions-item>
                <el-descriptions-item label="城市">{{ fpGeo.geolocation?.city_name || "--" }}</el-descriptions-item>
                <el-descriptions-item label="国家">
                  {{ fpGeo.geolocation?.country_name || fpGeo.geolocation?.country_code || "--" }}
                </el-descriptions-item>
                <el-descriptions-item label="时区">{{ fpGeo.geolocation?.timezone || "--" }}</el-descriptions-item>
                <el-descriptions-item label="ASN">{{ fpGeo.asn_name || fpGeo.asn || "--" }}</el-descriptions-item>
                <el-descriptions-item label="数据中心">
                  <el-tag v-if="fpGeo.datacenter_result" type="warning" size="small">
                    {{ fpGeo.datacenter_name || "是" }}
                  </el-tag>
                  <el-tag v-else type="success" size="small">否</el-tag>
                </el-descriptions-item>
              </el-descriptions>
            </div>

            <div class="detail-section">
              <h4 class="section-title">访问环境</h4>
              <el-descriptions :column="1" border size="small">
                <el-descriptions-item label="页面 URL">{{ fpDetail.url || "--" }}</el-descriptions-item>
                <el-descriptions-item label="来源">{{ fpDetail.client_referrer || "--" }}</el-descriptions-item>
                <el-descriptions-item label="UA">{{ fpDetail.user_agent || "--" }}</el-descriptions-item>
                <el-descriptions-item label="屏幕">{{ fpScreenLine || "--" }}</el-descriptions-item>
                <el-descriptions-item label="触屏">{{ fpTouchLine || "--" }}</el-descriptions-item>
                <el-descriptions-item v-if="fpExtraLine" label="其它">{{ fpExtraLine }}</el-descriptions-item>
              </el-descriptions>
            </div>

            <div v-if="fpVelocity" class="detail-section">
              <h4 class="section-title">活跃速度</h4>
              <el-descriptions :column="1" border size="small">
                <el-descriptions-item label="5 分钟事件">{{ fpVelocity.events?.["5_minutes"] ?? "--" }}</el-descriptions-item>
                <el-descriptions-item label="1 小时事件">{{ fpVelocity.events?.["1_hour"] ?? "--" }}</el-descriptions-item>
                <el-descriptions-item label="24 小时事件">{{ fpVelocity.events?.["24_hours"] ?? "--" }}</el-descriptions-item>
                <el-descriptions-item label="24 小时不同 IP">
                  {{ fpVelocity.distinct_ip?.["24_hours"] ?? "--" }}
                </el-descriptions-item>
              </el-descriptions>
            </div>

            <el-collapse>
              <el-collapse-item title="全部返回字段" name="all">
                <el-descriptions :column="1" border size="small">
                  <el-descriptions-item v-for="row in fpAllRows" :key="row.key" :label="row.key">
                    {{ row.value }}
                  </el-descriptions-item>
                </el-descriptions>
              </el-collapse-item>
              <el-collapse-item title="原始 JSON" name="raw">
                <pre class="fp-raw">{{ fpDetailText }}</pre>
              </el-collapse-item>
              <el-collapse-item v-if="fpDeviceText" title="自采设备" name="device">
                <pre class="fp-raw">{{ fpDeviceText }}</pre>
              </el-collapse-item>
            </el-collapse>
          </div>
        </div>
      </div>
    </el-dialog>

    <!-- 用户行为时间线弹窗 -->
    <el-dialog v-model="timelineDialogVisible" title="用户行为轨迹" width="800px" :close-on-click-modal="false">
      <div v-loading="timelineLoading" class="timeline-container">
        <div v-if="currentTimeline" class="timeline-content">
          <!-- 摘要信息 -->
          <div class="timeline-header">
            <el-descriptions :column="2" size="small" border>
              <el-descriptions-item label="Session ID">
                <el-text size="small" type="info">{{ currentTimeline.sessionId }}</el-text>
              </el-descriptions-item>
              <el-descriptions-item label="数据来源">
                <el-tag :type="currentTimeline.source === 'redis' ? 'success' : 'info'" size="small">
                  {{ currentTimeline.source === "redis" ? "Redis (实时)" : "MySQL (历史)" }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="进入时间">
                {{ currentTimeline.enterTime }}
              </el-descriptions-item>
              <el-descriptions-item label="离开时间">
                {{ currentTimeline.exitTime || "未离开" }}
              </el-descriptions-item>
              <el-descriptions-item label="停留时长">
                <el-text type="primary">{{ currentTimeline.durationText }}</el-text>
              </el-descriptions-item>
              <el-descriptions-item label="操作次数">
                <el-text type="warning">{{ currentTimeline.actions.length }} 次</el-text>
              </el-descriptions-item>
            </el-descriptions>
          </div>

          <!-- 时间线 -->
          <div class="timeline-list">
            <el-timeline>
              <el-timeline-item
                v-for="action in currentTimeline.actions"
                :key="action.sequence"
                :timestamp="action.time"
                :type="getActionType(action.type)"
                placement="top"
              >
                <div class="timeline-item-content">
                  <div class="action-description">
                    <el-tag :type="getActionTagType(action.type)" size="small">
                      {{ action.typeName }}
                    </el-tag>
                    <span class="action-text">{{ action.description }}</span>
                  </div>
                  <div v-if="action.detail" class="action-detail">
                    <el-text size="small" type="info"> 详情: {{ JSON.stringify(action.detail) }} </el-text>
                  </div>
                </div>
              </el-timeline-item>
            </el-timeline>
          </div>
        </div>
        <el-empty v-else description="暂无轨迹数据" />
      </div>
    </el-dialog>

    <!-- 导出IP对话框 -->
    <el-dialog v-model="exportDialogVisible" title="导出访客IP" width="400px">
      <el-form label-width="100px">
        <el-form-item label="时间范围">
          <el-select v-model="exportDays" placeholder="请选择天数" style="width: 100%">
            <el-option label="最近1天" :value="1" />
            <el-option label="最近3天" :value="3" />
            <el-option label="最近7天" :value="7" />
            <el-option label="最近15天" :value="15" />
            <el-option label="最近30天" :value="30" />
            <el-option label="最近60天" :value="60" />
            <el-option label="最近90天" :value="90" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="exportDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleExportIPs" :loading="exportIPLoading">确定导出</el-button>
      </template>
    </el-dialog>

    <!-- 导出 UA / 请求头（JSON）对话框 -->
    <el-dialog v-model="uaExportVisible" title="导出 UA / 请求头（JSON）" width="460px">
      <el-form label-width="90px">
        <el-form-item label="导出范围">
          <div style="display: flex; align-items: center; gap: 8px">
            <span>第</span>
            <el-input-number v-model="uaExportStart" :min="1" :step="100" controls-position="right" style="width: 130px" />
            <span>到第</span>
            <el-input-number v-model="uaExportEnd" :min="1" :step="100" controls-position="right" style="width: 130px" />
            <span>条</span>
          </div>
        </el-form-item>
        <el-form-item label="筛选条件">
          <span>{{ uaExportFilterText }}</span>
        </el-form-item>
      </el-form>
      <div style="font-size: 12px; line-height: 1.7; color: var(--el-text-color-secondary)">
        按当前列表的筛选条件和排序（最后访问时间倒序）取数，当前共 {{ pagination.total }} 条，单次最多导出 5000 条。<br />
        请求头只保留最近 7 天，更早的访客导出后 request_headers 为 null。
      </div>
      <template #footer>
        <el-button @click="uaExportVisible = false">取消</el-button>
        <el-button type="primary" @click="handleUaExport" :loading="uaExportLoading">导出 JSON</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from "vue";
import { ElMessage } from "element-plus";
// import { ElMessageBox } from "element-plus"; // 暂时不用
import {
  Monitor,
  TrendCharts,
  Refresh,
  RefreshRight,
  Delete,
  // Clock, // 暂时不用
  // View, // 暂时不用
  Connection,
  Search,
  Close,
  Checked,
  Warning
} from "@element-plus/icons-vue";
import { visitorIpApi, exportVisitorIPsUrl, type VisitorIp, type IpStatistics } from "@/api/modules/visitorIp";
// import { userBehaviorApi, type UserBehaviorTimeline } from "@/api/modules/userBehavior"; // 暂时不用
import { getProductListApi } from "@/api/modules/product";

const headerFieldLabels: { key: string; label: string }[] = [
  { key: "user-agent", label: "User-Agent" },
  { key: "accept", label: "Accept" },
  { key: "accept-language", label: "Accept-Language" },
  { key: "accept-encoding", label: "Accept-Encoding" },
  { key: "referer", label: "Referer" },
  { key: "upgrade-insecure-requests", label: "Upgrade-Insecure-Requests" },
  { key: "sec-ch-ua", label: "Sec-CH-UA" },
  { key: "sec-ch-ua-platform", label: "Sec-CH-UA-Platform" },
  { key: "sec-ch-ua-mobile", label: "Sec-CH-UA-Mobile" },
  { key: "sec-fetch-mode", label: "Sec-Fetch-Mode" },
  { key: "sec-fetch-dest", label: "Sec-Fetch-Dest" },
  { key: "sec-fetch-site", label: "Sec-Fetch-Site" }
];

const headerSignalText = (snapshot?: VisitorIp["request_headers"]) => (snapshot?.signals || []).join(" / ");

const headerClientText = (snapshot?: VisitorIp["request_headers"]) => {
  const client = snapshot?.client;
  if (!client) return "--";
  const parts = [client.browser || "other", client.os || "other"];
  if (client.major) parts.push("Chrome " + client.major);
  if (client.mobile) parts.push("手机");
  if (client.webview) parts.push("WebView");
  return parts.join(" / ");
};

const headerFieldRows = (snapshot?: VisitorIp["request_headers"]) =>
  headerFieldLabels.map(item => ({
    label: item.label,
    value: snapshot?.headers?.[item.key] || ""
  }));

const cfEdgeSummaryText = (snapshot?: VisitorIp["request_headers"]) => {
  const edge = snapshot?.cf_edge;
  if (!edge?.verified) return "--";
  const parts: string[] = [];
  if (edge.proto) parts.push(`协议:${edge.proto}`);
  if (edge.tls_ver) parts.push(`TLS:${edge.tls_ver}`);
  if (edge.tls_cipher) parts.push(`套件:${edge.tls_cipher}`);
  if (edge.tls_hello_len) parts.push(`HelloLen:${edge.tls_hello_len}`);
  if (edge.tls_ext_sha1) parts.push(`ExtSha1:${edge.tls_ext_sha1}`);
  if (edge.asn || edge.as_org) parts.push(`ASN:${edge.asn || ""}${edge.as_org ? " " + edge.as_org : ""}`.trim());
  if (edge.timezone) parts.push(`时区:${edge.timezone}`);
  return parts.join(" | ") || "已验签";
};

// 响应式数据
const loading = ref(false);
// const syncLoading = ref(false); // 暂时不用
const clearCacheLoading = ref(false);
const exportIPLoading = ref(false);
const exportDialogVisible = ref(false);
const exportDays = ref(7); // 默认7天
// 导出 UA / 请求头（JSON）
const uaExportVisible = ref(false);
const uaExportLoading = ref(false);
const uaExportStart = ref(1);
const uaExportEnd = ref(100);
const detailDialogVisible = ref(false);
const currentVisitorIp = ref<VisitorIp | null>(null);
const networkFlags: { key: keyof VisitorIp; label: string; block: boolean }[] = [
  { key: "privacy_vpn", label: "虚拟专用网络（VPN）", block: true },
  { key: "privacy_proxy", label: "开放代理", block: true },
  { key: "privacy_res_proxy", label: "住宅代理", block: true },
  { key: "privacy_relay", label: "匿名中继", block: true },
  { key: "privacy_tor", label: "洋葱网络（Tor）", block: true },
  { key: "is_anonymous", label: "匿名网络", block: true },
  { key: "is_hosting", label: "托管网络", block: true },
  { key: "is_place", label: "公共场所网络", block: false },
  { key: "is_anycast", label: "任播网络", block: false },
  { key: "is_mobile", label: "移动网络", block: false },
  { key: "is_satellite", label: "卫星网络", block: false }
];
const networkFlagValue = (row: VisitorIp, key: keyof VisitorIp): boolean | null => {
  if (row.ip_check_status) {
    if (row.ip_check_status === "failed") return null;
    try {
      const flags = typeof row.ip_check_flags === "string" ? JSON.parse(row.ip_check_flags) : row.ip_check_flags;
      return typeof flags?.[key] === "boolean" ? flags[key] : null;
    } catch {
      return null;
    }
  }
  if (!row.country && !row.country_code) return null;
  const value: unknown = row[key];
  if (key === "is_hosting" && (row.is_hosting === true || row.privacy_hosting === true)) return true;
  return value == null ? null : value === true || value === 1 || value === "1";
};
const ipCheckLabel = (row: VisitorIp): string => {
  switch (row.ip_check_status) {
    case "clean":
      return "未命中IP风险标记";
    case "risk":
      return "命中IP风险标记";
    case "failed":
      return "识别失败";
    default:
      return "未执行重新检测";
  }
};
const proxyHits = (row: VisitorIp): string =>
  row.ip_check_status === "failed"
    ? "识别失败，无法判定"
    : networkFlags
        .filter(flag => flag.block && networkFlagValue(row, flag.key) === true)
        .map(flag => flag.label)
        .join("、") || "无已知命中项";

const fpDetail = ref<any>(null);
const fpDetailLoading = ref(false);
const fpDetailText = computed(() => (fpDetail.value ? JSON.stringify(fpDetail.value, null, 2) : ""));
const fpDeviceText = computed(() =>
  fpDetail.value && fpDetail.value.device_profile ? JSON.stringify(fpDetail.value.device_profile, null, 2) : ""
);
const fpIdentification = computed(() => fpDetail.value?.identification || {});
const fpVisitorId = computed(() => fpIdentification.value.visitor_id || fpDetail.value?.visitor_id || "");
const fpEventId = computed(() => fpDetail.value?.event_id || currentVisitorIp.value?.fp_event_id || "");
const fpScore = computed(() => {
  const score = fpDetail.value?.suspect_score;
  if (score == null) return currentVisitorIp.value?.fp_suspect_score ?? null;
  if (typeof score === "number") return score;
  if (typeof score === "object" && score.result != null) return score.result;
  return score;
});
const fpConfidence = computed(() => {
  const confidence = fpIdentification.value.confidence;
  if (confidence == null) return currentVisitorIp.value?.fp_confidence ?? null;
  if (typeof confidence === "number") return confidence;
  return confidence.score ?? null;
});
const fpBotText = computed(() => {
  const bot = fpDetail.value?.bot;
  if (bot == null) return currentVisitorIp.value?.fp_bot || "";
  if (typeof bot === "string") {
    const type = fpDetail.value?.bot_type;
    return type ? `${bot} · ${type}` : bot;
  }
  if (typeof bot === "object") {
    return [bot.result, bot.type].filter(Boolean).join(" · ");
  }
  return String(bot);
});
const fpBrowserLine = computed(() => {
  const browser = fpDetail.value?.browser_details;
  if (!browser) return [fpDetail.value?.os, fpDetail.value?.device].filter(Boolean).join(" / ");
  return [browser.browser_name, browser.browser_full_version].filter(Boolean).join(" ");
});
const fpOsLine = computed(() => {
  const browser = fpDetail.value?.browser_details;
  if (!browser) return [fpDetail.value?.os, fpDetail.value?.os_version, fpDetail.value?.device].filter(Boolean).join(" / ");
  return [browser.os, browser.os_version, browser.device].filter(Boolean).join(" / ");
});
const fpModelLine = computed(() => {
  const raw = fpDetail.value?.raw_device_attributes || fpDetail.value?.device_details;
  if (!raw) return "";
  return [raw.device_manufacturer, raw.device_model].filter(Boolean).join(" ");
});
const fpScreenLine = computed(() => {
  const screen = fpDetail.value?.raw_device_attributes?.screen_resolution;
  return Array.isArray(screen) ? screen.join(" × ") : "";
});
const fpTouchLine = computed(() => {
  const touch = fpDetail.value?.raw_device_attributes?.touch_support;
  if (!touch) return "";
  return touch.max_touch_points != null ? `${touch.max_touch_points} 点` : "";
});
const fpExtraLine = computed(() => {
  const detail = fpDetail.value;
  if (!detail) return "";
  const raw = detail.raw_device_attributes || {};
  const parts = [
    raw.timezone ? `时区 ${raw.timezone}` : "",
    raw.webgl_basics?.renderer_unmasked ? `显卡 ${raw.webgl_basics.renderer_unmasked}` : ""
  ].filter(Boolean);
  return parts.join("；");
});
const fpSdkText = computed(() => {
  const sdk = fpDetail.value?.sdk;
  if (!sdk) return "";
  return [sdk.platform, sdk.version].filter(Boolean).join(" ");
});
const fpAllRows = computed(() => {
  if (!fpDetail.value) return [];
  const rows: { key: string; value: string }[] = [];
  const walk = (value: any, path: string) => {
    if (value == null || value === "") return;
    if (path === "device_profile") return;
    if (Array.isArray(value)) {
      if (!value.length) return;
      if (value.every(item => item == null || typeof item !== "object")) {
        rows.push({ key: path, value: value.join(", ") });
        return;
      }
      value.forEach((item, index) => walk(item, `${path}[${index}]`));
      return;
    }
    if (typeof value === "object") {
      Object.keys(value).forEach(key => walk(value[key], path ? `${path}.${key}` : key));
      return;
    }
    rows.push({ key: path, value: String(value) });
  };
  walk(fpDetail.value, "");
  return rows;
});
const fpGeo = computed(() => fpDetail.value?.ip_info?.v4 || fpDetail.value?.ip_info?.v6 || null);
const fpVelocity = computed(() => fpDetail.value?.velocity || null);
const isFpOn = (value: any) => value === true || value === 1 || value === "true" || value === "bad";
const fpJoin = (parts: any[]) =>
  parts.filter(item => item !== undefined && item !== null && item !== "" && item !== false).join(" · ");
const fpSignalItems = computed(() => {
  const detail = fpDetail.value;
  if (!detail) return [];
  const block = detail.ip_blocklist || {};
  return [
    {
      label: "VPN",
      on: isFpOn(detail.vpn),
      danger: true,
      extra: fpJoin([
        detail.vpn_confidence,
        detail.vpn_origin_country ? `来源 ${detail.vpn_origin_country}` : "",
        detail.vpn_origin_timezone
      ])
    },
    {
      label: "代理",
      on: isFpOn(detail.proxy),
      danger: true,
      extra: fpJoin([detail.proxy_confidence, detail.proxy_details?.proxy_type, detail.proxy_details?.provider])
    },
    { label: "无痕", on: isFpOn(detail.incognito), danger: false, extra: "" },
    {
      label: "篡改",
      on: isFpOn(detail.tampering),
      danger: true,
      extra: fpJoin([detail.tampering_confidence, detail.tampering_details?.anti_detect_browser ? "反检测浏览器" : ""])
    },
    { label: "虚拟机", on: isFpOn(detail.virtual_machine), danger: true, extra: "" },
    { label: "模拟器", on: isFpOn(detail.emulator) || isFpOn(detail.simulator), danger: true, extra: "" },
    { label: "开发者工具", on: isFpOn(detail.developer_tools), danger: false, extra: "" },
    { label: "中间人攻击", on: isFpOn(detail.mitm_attack), danger: true, extra: "" },
    { label: "位置伪造", on: isFpOn(detail.location_spoofing), danger: true, extra: "" },
    { label: "隐私设置", on: isFpOn(detail.privacy_settings), danger: false, extra: "" },
    { label: "Root / 越狱", on: isFpOn(detail.root_apps) || isFpOn(detail.jailbroken), danger: true, extra: "" },
    { label: "Frida", on: isFpOn(detail.frida), danger: true, extra: "" },
    { label: "克隆应用", on: isFpOn(detail.cloned_app), danger: true, extra: "" },
    { label: "高活跃设备", on: isFpOn(detail.high_activity_device), danger: true, extra: "" },
    { label: "请求回放", on: isFpOn(detail.replayed), danger: true, extra: "" },
    {
      label: "IP 拉黑",
      on: !!(block.email_spam || block.attack_source || block.tor_node),
      danger: true,
      extra: fpJoin([block.tor_node ? "Tor" : "", block.email_spam ? "垃圾邮件" : "", block.attack_source ? "攻击源" : ""])
    }
  ];
});
const formatFpTime = (value: any) => {
  if (value == null || value === "") return "--";
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return String(value);
  const ms = number < 1e12 ? number * 1000 : number;
  return formatDate(new Date(ms).toISOString());
};

// 用户行为时间线相关 - 暂时不用
// const timelineDialogVisible = ref(false);
// const timelineLoading = ref(false);
// const currentTimeline = ref<UserBehaviorTimeline | null>(null);

// 国家选项（与销售统计等页面保持一致）
const countryOptions = [
  { label: "日本", value: "JP" },
  { label: "中国", value: "CN" },
  { label: "英国", value: "GB" },
  { label: "斯洛伐克", value: "SK" },
  { label: "斯洛文尼亚", value: "SI" },
  { label: "波兰", value: "PL" },
  { label: "葡萄牙", value: "PT" },
  { label: "匈牙利", value: "HU" },
  { label: "西班牙", value: "ES" },
  { label: "意大利", value: "IT" },
  { label: "捷克", value: "CZ" },
  { label: "立陶宛", value: "LT" },
  { label: "拉脱维亚", value: "LV" },
  { label: "克罗地亚", value: "HR" },
  { label: "德国", value: "DE" },
  { label: "奥地利", value: "AT" },
  { label: "罗马尼亚", value: "RO" },
  { label: "法国", value: "FR" },
  { label: "比利时", value: "BE" },
  { label: "荷兰", value: "NL" },
  { label: "希腊", value: "GR" },
  { label: "保加利亚", value: "BG" },
  { label: "瑞典", value: "SE" },
  { label: "芬兰", value: "FI" },
  { label: "丹麦", value: "DK" },
  { label: "挪威", value: "NO" },
  { label: "爱尔兰", value: "IE" },
  { label: "瑞士", value: "CH" },
  { label: "爱沙尼亚", value: "EE" },
  { label: "塞尔维亚", value: "RS" },
  { label: "波黑", value: "BA" },
  { label: "黑山", value: "ME" },
  { label: "北马其顿", value: "MK" },
  { label: "阿尔巴尼亚", value: "AL" },
  { label: "美国", value: "US" }
];

// 搜索表单
const searchForm = reactive({
  ip: "",
  timeRange: "today", // 默认今天
  visitorType: "",
  productId: "",
  emParam: "",
  referer: "",
  country: ""
});

// 商品选择相关
const productDialogVisible = ref(false);
const productLoading = ref(false);
const productList = ref<any[]>([]);
const filteredProductList = ref<any[]>([]);
const productSearchKeyword = ref("");
const selectedProductName = ref("");
const productPagination = reactive({
  page: 1,
  size: 20,
  total: 0
});

// 分页数据
const pagination = reactive({
  page: 1,
  size: 20,
  total: 0
});

// 表格数据
const tableData = ref<VisitorIp[]>([]);
// const selectedRows = ref<VisitorIp[]>([]);

// 统计数据
const statistics = ref<IpStatistics>({
  totalIps: 0,
  todayIps: 0,
  totalBots: 0,
  totalProxies: 0,
  genuineCount: 0,
  fakeCount: 0,
  productTypeStats: [],
  sourceStats: [],
  deviceStats: []
});

// 格式化日期
const formatDate = (dateStr: string) => {
  if (!dateStr) return "--";
  return new Date(dateStr).toLocaleString("zh-CN");
};

// 获取地理位置字符串 - 暂时不用（已改为分字段显示）
/* const getLocationString = (row: VisitorIp) => {
  const parts = [];
  if (row.country) parts.push(row.country);
  if (row.region) parts.push(row.region);
  if (row.city) parts.push(row.city);
  return parts.length > 0 ? parts.join(" - ") : null;
}; */

// 判断是否为代理
const isProxy = (row: VisitorIp) => {
  const proxyKeywords = ["proxy", "vpn", "tor", "anonymizer"];
  const org = (row.organization || "").toLowerCase();
  return proxyKeywords.some(keyword => org.includes(keyword));
};

// 判断是否为数据中心
const isDataCenter = (row: VisitorIp) => {
  const datacenterKeywords = [
    "amazon",
    "google",
    "microsoft",
    "cloudflare",
    "digitalocean",
    "linode",
    "vultr",
    "aws",
    "gcp",
    "azure"
  ];
  const org = (row.organization || "").toLowerCase();
  return datacenterKeywords.some(keyword => org.includes(keyword));
};

// 获取类型名称
const getTypeName = (row: VisitorIp) => {
  if (isBot(row)) return "爬虫";
  if (isProxy(row)) return "代理";
  return "访客";
};

// 获取类型颜色
const getTypeColor = (row: VisitorIp) => {
  if (isBot(row)) return "primary";
  if (isProxy(row)) return "warning";
  return "success";
};

// 判断是否为异常爬虫（来自大厂但UA异常）
const isAuditBot = (row: VisitorIp) => {
  const bigTechOrgs = ["google", "facebook", "twitter", "linkedin", "microsoft", "bytedance", "tiktok"];
  const org = (row.organization || "").toLowerCase();
  const userAgent = (row.user_agent || "").trim();

  // 检查是否来自大厂组织
  const isFromBigTech = bigTechOrgs.some(tech => org.includes(tech));

  // 检查UA是否异常（为空或过短）
  const hasAbnormalUA = !userAgent || userAgent.length < 20;

  return isFromBigTech && hasAbnormalUA;
};

// 判断是否为爬虫
const isBot = (row: VisitorIp) => {
  // 先检查是否为异常爬虫
  if (isAuditBot(row)) return true;

  const botKeywords = [
    "bot",
    "crawler",
    "spider",
    "scraper",
    "crawl",
    "googlebot",
    "bingbot",
    "slurp",
    "duckduckbot",
    "facebook",
    "facebookexternalhit",
    "facebot",
    "twitter",
    "twitterbot",
    "linkedin",
    "linkedinbot",
    "whatsapp",
    "telegrambot",
    "bytedance",
    "bytespider",
    "semrush",
    "ahrefs",
    "mj12bot",
    "petalbot",
    "yandex",
    "baidu"
  ];
  const userAgent = (row.user_agent || "").toLowerCase();
  const org = (row.organization || "").toLowerCase();

  // 检查 user_agent 和 organization
  return botKeywords.some(keyword => userAgent.includes(keyword) || org.includes(keyword));
};

// 获取设备信息
const getDeviceInfo = (row: VisitorIp) => {
  const userAgent = row.user_agent || "";
  if (userAgent.includes("Mobile")) return "Mobile";
  if (userAgent.includes("Tablet")) return "Tablet";
  if (userAgent.includes("Desktop")) return "Desktop";
  return null;
};

// 获取系统信息
const getSystemInfo = (row: VisitorIp) => {
  const userAgent = row.user_agent || "";
  // 先检查移动设备，避免Android被识别为Linux
  if (userAgent.includes("Android")) return "Android";
  if (userAgent.includes("iOS") || userAgent.includes("iPhone") || userAgent.includes("iPad")) return "iOS";
  // 再检查桌面系统
  if (userAgent.includes("Windows")) return "Windows";
  if (userAgent.includes("Mac")) return "macOS";
  if (userAgent.includes("Linux")) return "Linux";
  return null;
};

// 获取爬虫名称
const getBotName = (row: VisitorIp) => {
  const userAgent = (row.user_agent || "").toLowerCase();
  const org = (row.organization || "").toLowerCase();

  // 优先检查异常爬虫
  if (isAuditBot(row)) {
    if (org.includes("google")) return "Google 异常爬虫";
    if (org.includes("facebook")) return "Facebook 异常爬虫";
    if (org.includes("twitter")) return "Twitter 异常爬虫";
    if (org.includes("linkedin")) return "LinkedIn 异常爬虫";
    if (org.includes("microsoft")) return "Microsoft 异常爬虫";
    if (org.includes("bytedance") || org.includes("tiktok")) return "TikTok 异常爬虫";
    return "异常爬虫";
  }

  if (userAgent.includes("googlebot") || (org.includes("google") && userAgent.includes("bot"))) return "Googlebot";
  if (userAgent.includes("bingbot") || (org.includes("microsoft") && userAgent.includes("bot"))) return "BingBot";
  if (userAgent.includes("facebook")) return "Facebook Crawler";
  if (userAgent.includes("twitter")) return "Twitter Bot";
  if (userAgent.includes("ahrefs") || org.includes("ahrefs")) return "aHrefs Bot";
  if (userAgent.includes("httpx")) return "httpx";
  if (userAgent.includes("barkrowler")) return "Barkrowler";
  if (isBot(row)) return "通用爬虫";
  return null;
};

// 获取爬虫说明
const getBotDescription = (row: VisitorIp) => {
  const userAgent = (row.user_agent || "").toLowerCase();
  const org = (row.organization || "").toLowerCase();

  // 异常爬虫说明
  if (isAuditBot(row)) {
    return "疑似大厂抓取爬虫（无UA或异常UA）";
  }

  if (userAgent.includes("googlebot") || (org.includes("google") && userAgent.includes("bot"))) return "搜索引擎蜘蛛";
  if (userAgent.includes("bingbot") || (org.includes("microsoft") && userAgent.includes("bot"))) return "搜索引擎蜘蛛";
  if (userAgent.includes("facebook")) return "社交媒体爬虫";
  if (userAgent.includes("twitter")) return "社交媒体爬虫";
  if (userAgent.includes("ahrefs") || org.includes("ahrefs")) return "SEO分析爬虫";
  if (isBot(row)) return "通用网络爬虫";
  return null;
};

// 获取产品类型标签颜色
// 分类落地页"商品卡点击"状态配色
// passed=正常跳转商品页 / blocked=触发蜜罐防护重定向至首页 / mixed=两者兼有
const getCardClickColor = (status: string): "success" | "warning" | "info" | "primary" | "danger" => {
  const colorMap: Record<string, "success" | "warning" | "info" | "primary" | "danger"> = {
    passed: "success",
    blocked: "danger",
    mixed: "warning"
  };
  return colorMap[status] || "info";
};

// 鼠标悬停显示点击明细
const cardClickTitle = (c: any) => {
  if (!c) return "";
  const parts = [
    `累计点击 ${c.count} 次`,
    `跳真实商品 ${c.to_product} 次 / 被打回首页 ${c.to_home} 次`,
    c.last_page ? `最后落地页: ${c.last_page}` : "",
    c.last_index !== null && c.last_index !== undefined ? `最后点击第 ${c.last_index + 1} 张卡` : "",
    c.last_product ? `最后商品: ${c.last_product}` : "",
    c.last_at ? `最后点击: ${c.last_at}` : ""
  ];
  return parts.filter(Boolean).join("\n");
};

const getProductTypeColor = (type: string): "success" | "warning" | "info" | "primary" | "danger" => {
  const colorMap: Record<string, "success" | "warning" | "info" | "primary" | "danger"> = {
    A: "primary",
    B: "success",
    C: "warning",
    D: "danger",
    E: "info"
  };
  return colorMap[type] || "info";
};

// 获取产品类型标签文本
const getProductTypeLabel = (type: string) => {
  const labelMap: Record<string, string> = {
    A: "A页",
    B: "B页",
    C: "C页",
    D: "D页",
    E: "E页"
  };
  return labelMap[type] || type;
};

// 获取来源标签类型
const getSourceTagType = (source: string): "success" | "warning" | "info" | "primary" | "danger" => {
  const typeMap: Record<string, "success" | "warning" | "info" | "primary" | "danger"> = {
    YouTube: "danger",
    "Android App": "success",
    Google: "primary",
    Facebook: "primary",
    Instagram: "warning",
    TikTok: "danger",
    "Twitter/X": "info",
    直接访问: "info",
    其他: "info"
  };
  return typeMap[source] || "info";
};

// 获取时间范围标签
const getTimeRangeLabel = () => {
  const labelMap: Record<string, string> = {
    today: "今天",
    yesterday: "昨天",
    week: "本周",
    month: "本月",
    all: "全部时间"
  };
  return labelMap[searchForm.timeRange] || "今天";
};

// 获取访客IP列表
const getVisitorIps = async () => {
  try {
    loading.value = true;
    const params = {
      page: pagination.page,
      size: pagination.size,
      ...searchForm
    };

    const response = await visitorIpApi.getVisitorIps(params);
    if (response.code === 200) {
      tableData.value = response.data.list;
      pagination.total = response.data.total;
    }
  } catch (error) {
    console.error("获取访客IP列表失败:", error);
    ElMessage.error("获取访客IP列表失败");
  } finally {
    loading.value = false;
  }
};

// 获取统计数据
const loadStatistics = async () => {
  try {
    const response = await visitorIpApi.getIpStatistics({
      timeRange: searchForm.timeRange || "today"
    });
    if (response.code === 200) {
      statistics.value = response.data;
    }
  } catch (error) {
    console.error("获取统计数据失败:", error);
    ElMessage.error("获取统计数据失败");
  }
};

// 搜索
const handleSearch = () => {
  pagination.page = 1;
  getVisitorIps();
  loadStatistics(); // 同时更新统计数据
};

// 重置搜索
const handleReset = () => {
  Object.assign(searchForm, {
    ip: "",
    timeRange: "today", // 重置为默认今天
    country: "",
    visitorType: "",
    productId: "",
    emParam: "",
    referer: ""
  });
  selectedProductName.value = "";
  handleSearch();
};

// 加载商品列表
const loadProducts = async () => {
  try {
    productLoading.value = true;
    const { data } = await getProductListApi({
      page: productPagination.page,
      size: productPagination.size
    });
    productList.value = data.list || [];
    filteredProductList.value = data.list || [];
    productPagination.total = data.total || 0;
  } catch (error: any) {
    ElMessage.error("加载商品列表失败");
  } finally {
    productLoading.value = false;
  }
};

// 搜索商品
const handleProductSearch = () => {
  if (!productSearchKeyword.value) {
    filteredProductList.value = productList.value;
    return;
  }
  const keyword = productSearchKeyword.value.toLowerCase();
  filteredProductList.value = productList.value.filter(
    product => product.title?.toLowerCase().includes(keyword) || product.spu_id?.toLowerCase().includes(keyword)
  );
};

// 选择商品
const handleProductSelect = (product: any) => {
  searchForm.productId = product.spu_id;
  selectedProductName.value = product.title;
  productDialogVisible.value = false;
  ElMessage.success(`已选择商品: ${product.title}`);
};

// 清除商品筛选
const clearProduct = () => {
  searchForm.productId = "";
  selectedProductName.value = "";
};

// 一键同步用户轨迹 - 暂时不用
/* const handleSyncBehaviorData = async () => {
  try {
    await ElMessageBox.confirm("确定要同步Redis中的用户行为数据到MySQL吗？", "同步确认", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning"
    });

    syncLoading.value = true;
    const { data } = await visitorIpApi.syncBehaviorData();

    if (data.successCount > 0) {
      ElMessage.success(`同步完成！成功: ${data.successCount} 条，失败: ${data.failCount} 条`);
      // 刷新列表和统计
      await Promise.all([getVisitorIps(), loadStatistics()]);
    } else {
      ElMessage.info("没有数据需要同步");
    }
  } catch (error: any) {
    if (error !== "cancel") {
      ElMessage.error(error.message || "同步失败");
    }
  } finally {
    syncLoading.value = false;
  }
}; */

// 分页大小改变
const handleSizeChange = (size: number) => {
  pagination.size = size;
  pagination.page = 1;
  getVisitorIps();
};

// 当前页改变
const handleCurrentChange = (page: number) => {
  pagination.page = page;
  getVisitorIps();
};

// 选择改变（暂时未使用，保留以备后用）
// const handleSelectionChange = (selection: VisitorIp[]) => {
//   selectedRows.value = selection;
// };

// 查看详情
const loadFpDetail = async (eventId?: string) => {
  fpDetail.value = null;
  if (!eventId) return;
  fpDetailLoading.value = true;
  try {
    const response = await visitorIpApi.getFpEvent(eventId);
    if (response.code === 200) {
      fpDetail.value = response.data;
    }
  } catch (error) {
    fpDetail.value = null;
  } finally {
    fpDetailLoading.value = false;
  }
};

const handleView = async (row: VisitorIp) => {
  try {
    const response = await visitorIpApi.getVisitorIp(row.ip_address);
    if (response.code === 200) {
      currentVisitorIp.value = response.data;
      detailDialogVisible.value = true;
      loadFpDetail(response.data?.fp_event_id);
    }
  } catch (error) {
    console.error("获取IP详情失败:", error);
    ElMessage.error("获取IP详情失败");
  }
};

// 删除（已隐藏）
// const handleDelete = async (row: VisitorIp) => {
//   try {
//     await ElMessageBox.confirm(`确定要删除IP"${row.ip_address}"的记录吗？`, "确认删除", {
//       confirmButtonText: "确定",
//       cancelButtonText: "取消",
//       type: "warning"
//     });

//     const response = await visitorIpApi.deleteVisitorIp(row.ip_address);
//     if (response.code === 200) {
//       ElMessage.success("删除成功");
//       getVisitorIps();
//       loadStatistics();
//     }
//   } catch (error) {
//     if (error !== "cancel") {
//       console.error("删除访客IP失败:", error);
//       ElMessage.error("删除失败");
//     }
//   }
// };

// 一键清空IP缓存
const handleClearAllCache = async () => {
  try {
    clearCacheLoading.value = true;
    const response = await visitorIpApi.clearAllIpCache();
    if (response.code === 200) {
      ElMessage.success(response.message || `成功清理 ${response.data?.count || 0} 个IP缓存`);
    } else {
      ElMessage.error(response.message || "清空缓存失败");
    }
  } catch (error) {
    console.error("清空IP缓存失败:", error);
    ElMessage.error("清空缓存失败");
  } finally {
    clearCacheLoading.value = false;
  }
};

// 显示导出对话框
const showExportDialog = () => {
  exportDialogVisible.value = true;
};

// 导出访客IP（按国家分组）
const handleExportIPs = async () => {
  try {
    exportIPLoading.value = true;

    // 获取导出URL（带天数参数）
    const exportUrl = exportVisitorIPsUrl(exportDays.value);

    // 创建一个隐藏的a标签来触发下载
    const link = document.createElement("a");
    link.href = exportUrl;
    link.download = `visitor_ips_last_${exportDays.value}_days_${new Date().getTime()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    ElMessage.success(`访客IP导出已开始（最近${exportDays.value}天），请稍候...`);
    exportDialogVisible.value = false;
  } catch (error) {
    console.error("导出访客IP失败:", error);
    ElMessage.error("导出访客IP失败");
  } finally {
    exportIPLoading.value = false;
  }
};

// 导出 UA / 请求头：当前列表筛选条件的文字说明
const uaExportFilterText = computed(() => {
  const timeMap: Record<string, string> = { today: "今天", yesterday: "昨天", week: "本周", month: "本月" };
  const typeMap: Record<string, string> = { bot: "爬虫", proxy: "代理", visitor: "访客" };
  const parts = [`时间：${timeMap[searchForm.timeRange] || "全部时间"}`];
  if (searchForm.visitorType) parts.push(`类型：${typeMap[searchForm.visitorType] || searchForm.visitorType}`);
  if (searchForm.country) parts.push(`国家：${searchForm.country}`);
  if (searchForm.productId) parts.push(`商品：${selectedProductName.value || searchForm.productId}`);
  if (searchForm.emParam) parts.push(`推广参数：${searchForm.emParam}`);
  if (searchForm.referer) parts.push(`来源页面：${searchForm.referer}`);
  if (searchForm.ip) parts.push(`IP：${searchForm.ip}`);
  return parts.join("，");
});

const showUaExportDialog = () => {
  uaExportVisible.value = true;
};

// 导出 UA / 请求头为 JSON 文件
const handleUaExport = async () => {
  const start = Math.floor(uaExportStart.value || 1);
  const end = Math.floor(uaExportEnd.value || start);
  if (end < start) {
    ElMessage.warning("结束条数不能小于开始条数");
    return;
  }
  if (end - start + 1 > 5000) {
    ElMessage.warning("单次最多导出 5000 条");
    return;
  }
  try {
    uaExportLoading.value = true;
    const params: Record<string, string | number> = { start, end };
    for (const [key, value] of Object.entries(searchForm)) {
      if (value !== "" && value != null) params[key] = value as string;
    }
    const response = await visitorIpApi.exportVisitorIpsJson(params);
    if (Number(response.code) !== 200) {
      ElMessage.error(response.msg || "导出失败");
      return;
    }
    const { meta, items } = response.data;
    if (!items.length) {
      ElMessage.warning("这个范围内没有数据");
      return;
    }
    const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, "");
    link.href = url;
    link.download = `visitors_ua_headers_${start}-${end}_${stamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    ElMessage.success(`已导出 ${meta.count} 条，其中 ${meta.with_headers} 条带请求头`);
    uaExportVisible.value = false;
  } catch (error) {
    console.error("导出 UA/请求头失败:", error);
    ElMessage.error("导出失败");
  } finally {
    uaExportLoading.value = false;
  }
};

// 重新识别单个IP
const handleRefreshIp = async (row: VisitorIp) => {
  try {
    ElMessage.info(`正在重新识别 IP: ${row.ip_address}...`);
    const response = await visitorIpApi.refreshIpInfo(row.ip_address);
    if (response.code === 200) {
      if (response.data?.status === "failed") ElMessage.error(response.data.reason);
      else if (response.data?.status === "risk") ElMessage.warning(response.data.reason);
      else ElMessage.success(response.data?.reason || "本次IP风险检测完成");
      // 刷新列表
      await getVisitorIps();
    } else {
      ElMessage.error(response.message || "重新识别失败");
      await getVisitorIps();
    }
  } catch (error) {
    console.error("重新识别IP失败:", error);
    ElMessage.error("重新识别IP失败");
    await getVisitorIps();
  }
};

// 手动从Redis获取用户行为数据 - 暂时不用
/* const handleFetchFromRedis = async (row: any) => {
  try {
    const response = await userBehaviorApi.fetchFromRedis(row.ip_address);
    if (response.code === 200) {
      if (response.data) {
        // 更新该行的数据
        row.behaviorSummary = response.data;
        ElMessage.success("获取成功（来自Redis）");
      } else {
        // 没有数据
        ElMessage.info("Redis中暂无该IP的轨迹数据");
      }
    }
  } catch (error: any) {
    console.error("从Redis获取数据失败:", error);
    ElMessage.error("获取失败");
  }
}; */

// 查看用户行为时间线 - 暂时不用
/* const handleViewTimeline = async (row: any) => {
  try {
    if (!row.behaviorSummary) {
      ElMessage.warning("该IP暂无行为轨迹数据");
      return;
    }

    timelineLoading.value = true;
    timelineDialogVisible.value = true;
    currentTimeline.value = null;

    const params = {
      sessionId: row.behaviorSummary.sessionId,
      ip: row.ip_address,
      productId: row.behaviorSummary.productId,
      date: row.behaviorSummary.visitDate.replace(/-/g, "")
    };

    const response = await userBehaviorApi.getTimeline(params);
    if (response.code === 200) {
      currentTimeline.value = response.data;
    }
  } catch (error) {
    console.error("获取用户行为轨迹失败:", error);
    ElMessage.error("获取用户行为轨迹失败");
  } finally {
    timelineLoading.value = false;
  }
}; */

// 获取操作类型对应的时间线类型 - 暂时不用
/* const getActionType = (actionType: string): "primary" | "success" | "warning" | "danger" | "info" => {
  const typeMap: Record<string, "primary" | "success" | "warning" | "danger" | "info"> = {
    enter: "success",
    leave: "info",
    scroll: "primary",
    click_sku: "warning",
    select_province: "warning",
    select_city: "warning",
    fill_name: "warning",
    fill_phone: "warning",
    submit_order: "danger",
    order_success: "success",
    order_fail: "danger"
  };
  return typeMap[actionType] || "info";
};

// 获取操作类型对应的标签类型 - 暂时不用
const getActionTagType = (actionType: string): "primary" | "success" | "warning" | "danger" | "info" => {
  const typeMap: Record<string, "primary" | "success" | "warning" | "danger" | "info"> = {
    enter: "success",
    leave: "info",
    scroll: "",
    click_sku: "warning",
    select_province: "primary",
    select_city: "primary",
    fill_name: "warning",
    fill_phone: "warning",
    submit_order: "danger",
    order_success: "success",
    order_fail: "danger"
  };
  return typeMap[actionType] || "info";
}; */

// 组件挂载
onMounted(() => {
  getVisitorIps();
  loadStatistics();
  loadProducts();
});
</script>

<style scoped>
.fp-raw {
  max-height: 320px;
  overflow: auto;
  white-space: pre-wrap;
  font-size: 12px;
  line-height: 1.4;
}
.detail-split {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  align-items: start;
  max-height: 72vh;
}
.detail-pane {
  min-width: 0;
  max-height: 72vh;
  overflow: auto;
  padding-right: 4px;
}
.detail-pane-fp {
  border-left: 1px solid #ebeef5;
  padding-left: 20px;
}
.pane-title {
  font-size: 16px;
  font-weight: 700;
  color: #303133;
  margin-bottom: 16px;
}
.fp-empty {
  color: #909399;
  font-size: 13px;
  padding: 24px 0;
}
.fp-extra {
  margin-left: 8px;
  color: #909399;
  font-size: 12px;
}
@media (max-width: 1100px) {
  .detail-split {
    grid-template-columns: 1fr;
    max-height: none;
  }
  .detail-pane,
  .detail-pane-fp {
    max-height: none;
    border-left: 0;
    padding-left: 0;
  }
}
.visitor-ip-list {
  padding: 20px;
}

.search-card {
  margin-bottom: 20px;
}

.product-select-dialog {
  .el-table {
    cursor: pointer;
  }

  .el-table__row:hover {
    background-color: #f5f7fa;
  }
}

.search-form {
  margin-bottom: 0;
}

.statistics-title {
  margin: 20px 0 10px 0;

  h3 {
    font-size: 18px;
    font-weight: 600;
    color: #303133;
    margin: 0;
    padding-left: 10px;
    border-left: 4px solid #409eff;
  }
}

.statistics-cards {
  margin-bottom: 20px;
}

.stat-card {
  position: relative;
  overflow: hidden;
}

.stat-card .stat-content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.stat-card .stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #409eff;
  margin-bottom: 5px;
}

.stat-card .stat-label {
  font-size: 14px;
  color: #666;
}

.stat-card .stat-icon {
  position: absolute;
  top: 20px;
  right: 20px;
  font-size: 24px;
  color: #409eff;
  opacity: 0.3;
}

.stat-card.genuine .stat-value {
  color: #67c23a;
}

.stat-card.genuine .stat-icon {
  color: #67c23a;
}

.stat-card.fake .stat-value {
  color: #f56c6c;
}

.stat-card.fake .stat-icon {
  color: #f56c6c;
}

.table-card {
  margin-bottom: 20px;
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.table-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.table-actions {
  display: flex;
  gap: 10px;
}

.pagination-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

.text-gray-400 {
  color: #9ca3af;
}

.ip-detail {
  padding: 10px 0;
}

.location-info {
  margin-top: 20px;
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 4px;
}

.location-info h4 {
  margin: 0 0 10px 0;
  color: #303133;
}

.location-info p {
  margin: 5px 0;
  color: #666;
}

.referer-info {
  word-break: break-all;
}

/* IP列表样式 */
.ip-list {
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
}

.ip-item {
  border-bottom: 1px solid #e4e7ed;
  padding: 20px;
  transition: background-color 0.3s;
}

.ip-item:hover {
  background-color: #f8f9fa;
}

.ip-item.last-item {
  border-bottom: none;
}

.ip-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.ip-address {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  font-family: "Courier New", monospace;
}

.ip-actions {
  display: flex;
  gap: 8px;
}

.ip-content {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr 1fr;
  gap: 20px;
}

.ip-section {
  min-height: 120px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #606266;
  margin-bottom: 12px;
  padding-bottom: 6px;
  border-bottom: 1px solid #e4e7ed;
}

.address-info,
.organization-info,
.basic-type,
.detailed-type,
.privacy-info,
.carrier-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.address-line,
.type-line,
.org-line,
.privacy-line,
.carrier-line {
  display: flex;
  align-items: center;
  gap: 8px;
}

.label {
  font-size: 13px;
  color: #909399;
  min-width: 40px;
}

.value {
  font-size: 13px;
  color: #303133;
  flex: 1;
}

.value.referer {
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #409eff;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
}

.org-line .value {
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.org-tags {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  margin-top: 4px;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .ip-content {
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 768px) {
  .ip-content {
    grid-template-columns: 1fr;
  }

  .ip-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .ip-actions {
    width: 100%;
    justify-content: flex-end;
  }
}

/* IP 详情对话框样式 */
.ip-detail {
  padding: 0;
}

.detail-section {
  margin-bottom: 24px;
}

.detail-section:last-child {
  margin-bottom: 0;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 12px 0;
  padding-left: 10px;
  border-left: 4px solid #409eff;
}

/* Privacy 隐私检测标签样式 */
.privacy-tags {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.privacy-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.network-reason {
  white-space: normal;
  overflow-wrap: anywhere;
  font-size: 12px;
  line-height: 1.6;
}

.privacy-label {
  font-size: 13px;
  color: #606266;
  font-weight: 500;
  min-width: 50px;
}

/* 推荐追踪样式 */
.recommend-tracking {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.recommend-track-item {
  padding: 10px;
  background: #f0f9ff;
  border-radius: 6px;
  border-left: 3px solid #409eff;
}

.track-product-id {
  font-size: 12px;
  color: #606266;
  margin-bottom: 8px;
  font-weight: 600;
}

.track-info {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 6px;
}

.track-clicks {
  margin-top: 6px;
  padding: 8px;
  background: white;
  border-radius: 4px;
}

.clicked-products {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.clicked-product {
  font-size: 12px;
  color: #67c23a;
  font-family: "Courier New", monospace;
  padding: 2px 0;
}

.feature-item .el-tag {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 50px;
  justify-content: center;
}

/* 用户轨迹样式 */
.product-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.product-line {
  display: flex;
  align-items: center;
  gap: 8px;
}

.behavior-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.behavior-summary {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}

.behavior-actions {
  display: flex;
  gap: 8px;
}

.duration-text {
  font-size: 14px;
  color: #409eff;
  font-weight: 500;
}

.no-data-text {
  font-size: 14px;
  color: #999;
}

/* 时间线弹窗样式 */
.timeline-container {
  min-height: 300px;
  max-height: 70vh;
  overflow-y: auto;
}

.timeline-content {
  padding: 10px 0;
}

.timeline-header {
  margin-bottom: 24px;
}

.timeline-list {
  margin-top: 20px;
}

.timeline-item-content {
  padding: 8px 0;
}

.action-description {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 6px;
}

.action-text {
  font-size: 14px;
  color: #303133;
}

.action-detail {
  margin-top: 6px;
  padding-left: 8px;
  border-left: 2px solid #e4e7ed;
}

/* Element Plus 时间线样式覆盖 */
:deep(.el-timeline-item__timestamp) {
  font-size: 12px;
  color: #909399;
}

:deep(.el-timeline-item__content) {
  padding-bottom: 16px;
}

/* 来源统计卡片样式 */
.source-stats-card {
  .card-header {
    margin-bottom: 20px;

    h3 {
      font-size: 16px;
      font-weight: 600;
      color: #303133;
      margin: 0;
    }
  }

  .source-stats-list {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
  }

  .source-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-width: 180px;
    padding: 12px 16px;
    background: #f8f9fa;
    border-radius: 8px;
    transition: all 0.3s;

    &:hover {
      background: #e9ecef;
      transform: translateY(-2px);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    }
  }

  .source-name {
    flex: 1;
    margin-right: 12px;
  }

  .source-count {
    display: flex;
    align-items: baseline;
    gap: 4px;

    .count-value {
      font-size: 20px;
      font-weight: 600;
      color: #409eff;
    }

    .count-label {
      font-size: 12px;
      color: #909399;
    }
  }
}
</style>
