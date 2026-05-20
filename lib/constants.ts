export const knowledgeCategories = [
  "业务介绍",
  "接单规则",
  "售后规则",
  "客户话术",
  "价格说明",
  "风控词库"
] as const;

export const platforms = ["朋友圈", "小红书", "抖音", "视频号", "公众号", "官网文章"] as const;

export const calendarStatuses = ["待发布", "已发布", "已复盘"] as const;

export const customerTypes = ["直客", "代理", "未知"] as const;

export const leadTags = ["直客", "代理", "新卖家", "老卖家", "急单", "高风险", "价格敏感", "高价值"] as const;

export const contentSkills = [
  "亚马逊评价业务",
  "优势卖点",
  "风险科普",
  "新品冷启动",
  "客户转化话术",
  "代理招商",
  "价格异议处理"
] as const;

export const sensitiveReplacements: Record<string, string> = {
  "直评": "亚马逊评价反馈管理",
  "刷评": "页面信任度建设",
  "买评": "评价风险诊断",
  "上评": "评价反馈维护",
  "控评": "评价反馈管理",
  "保上": "稳定资源",
  "保证不掉": "评分问题分析",
  "操纵评价": "评价风险诊断",
  "上评号": "链接基础维护",
  "拉星级": "展示异常"
};
