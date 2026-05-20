import { db, getDb, today, type ContentWithMetric } from "@/lib/db";

export function safeRate(part = 0, total = 0) {
  return total > 0 ? part / total : 0;
}

export function leadScore(row: Partial<ContentWithMetric>) {
  return (
    Number(row.wechat_adds ?? 0) * 35 +
    Number(row.dms ?? 0) * 25 +
    Number(row.comments ?? 0) * 15 +
    Number(row.favorites ?? 0) * 10 +
    Number(row.views ?? 0) * 0.01 +
    Number(row.likes ?? 0) * 5
  );
}

export async function getContentMetrics() {
  await getDb();
  return db
    .prepare(
      `SELECT c.*, m.views, m.likes, m.favorites, m.comments, m.dms, m.wechat_adds, m.deals, m.revenue, m.customer_type, m.notes
       FROM contents c
       LEFT JOIN metrics m ON m.content_id = c.id
       ORDER BY c.created_at DESC`
    )
    .all() as ContentWithMetric[];
}

export async function getDashboardStats() {
  await getDb();
  const currentDay = today();
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const weekStart = sevenDaysAgo.toISOString().slice(0, 10);

  const todayGenerated = db
    .prepare("SELECT COUNT(*) AS count FROM contents WHERE date(created_at) = ?")
    .get(currentDay) as { count: number };
  const todayPending = db
    .prepare("SELECT COUNT(*) AS count FROM calendar_items WHERE publish_date = ? AND status = '待发布'")
    .get(currentDay) as { count: number };
  const todayWechat = db
    .prepare(
      `SELECT COALESCE(SUM(m.wechat_adds), 0) AS total
       FROM metrics m JOIN contents c ON c.id = m.content_id
       WHERE date(c.created_at) = ?`
    )
    .get(currentDay) as { total: number };
  const todayRevenue = db
    .prepare(
      `SELECT COALESCE(SUM(m.revenue), 0) AS total
       FROM metrics m JOIN contents c ON c.id = m.content_id
       WHERE date(c.created_at) = ?`
    )
    .get(currentDay) as { total: number };

  const platformRows = db
    .prepare(
      `SELECT c.platform, COALESCE(SUM(m.wechat_adds), 0) AS wechat_adds
       FROM contents c LEFT JOIN metrics m ON m.content_id = c.id
       WHERE date(c.created_at) >= ?
       GROUP BY c.platform
       ORDER BY wechat_adds DESC
       LIMIT 1`
    )
    .all(weekStart) as { platform: string; wechat_adds: number }[];

  const topicRows = db
    .prepare(
      `SELECT c.topic, COALESCE(SUM(m.wechat_adds), 0) AS wechat_adds
       FROM contents c LEFT JOIN metrics m ON m.content_id = c.id
       WHERE date(c.created_at) >= ?
       GROUP BY c.topic
       ORDER BY wechat_adds DESC
       LIMIT 1`
    )
    .all(weekStart) as { topic: string; wechat_adds: number }[];

  const trend = Array.from({ length: 7 }).map((_, index) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - index));
    const day = d.toISOString().slice(0, 10);
    const row = db
      .prepare(
        `SELECT COALESCE(SUM(m.wechat_adds), 0) AS wechat_adds, COALESCE(SUM(m.revenue), 0) AS revenue
         FROM metrics m JOIN contents c ON c.id = m.content_id
         WHERE date(c.created_at) = ?`
      )
      .get(day) as { wechat_adds: number; revenue: number };
    return { day: day.slice(5), ...row };
  });

  return {
    todayGenerated: todayGenerated.count,
    todayPending: todayPending.count,
    todayWechat: todayWechat.total,
    todayRevenue: todayRevenue.total,
    bestPlatform: platformRows[0]?.platform ?? "暂无数据",
    bestTopic: topicRows[0]?.topic ?? "暂无数据",
    trend
  };
}

export async function getOptimizationAdvice(rows?: ContentWithMetric[]) {
  const sourceRows = rows ?? (await getContentMetrics());
  const withScores = sourceRows.map((row) => ({
    ...row,
    score: leadScore(row),
    dmRate: safeRate(Number(row.dms ?? 0), Number(row.views ?? 0)),
    wechatRate: safeRate(Number(row.wechat_adds ?? 0), Number(row.views ?? 0))
  }));

  const bestTopic = groupBest(withScores, "topic");
  const bestPlatform = groupBest(withScores, "platform");
  const highTrafficLowConversion = withScores
    .filter((row) => Number(row.views ?? 0) >= 100 && Number(row.wechat_adds ?? 0) === 0)
    .slice(0, 3);
  const titleHints = withScores
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((row) => row.title);

  return {
    topic: bestTopic ? `继续放大“${bestTopic.name}”相关选题，当前综合获客评分最高。` : "先生成并发布内容，录入数据后系统会判断高效选题。",
    title: titleHints.length ? `近期有效标题偏向：${titleHints.join("；")}` : "标题建议先使用“痛点 + 场景 + 结果”的结构。",
    platform: bestPlatform ? `本周更容易获客的平台是“${bestPlatform.name}”。` : "暂无足够平台数据，建议先覆盖朋友圈、小红书、抖音各1条。",
    conversion: highTrafficLowConversion.length
      ? `这些内容有流量但没转化：${highTrafficLowConversion.map((row) => row.title).join("；")}。建议加强评论区回复和私信引导。`
      : "暂未发现明显“有流量无转化”的内容。",
    tomorrow: bestTopic
      ? `明天建议生成：${bestTopic.name}避坑清单、客户案例拆解、价格沟通话术。`
      : "明天建议生成：业务介绍、接单规则、价格说明三个基础主题。"
  };
}

function groupBest<T extends Record<string, unknown>>(rows: (T & { score: number })[], key: keyof T) {
  const map = new Map<string, number>();
  for (const row of rows) {
    const name = String(row[key] ?? "");
    map.set(name, (map.get(name) ?? 0) + row.score);
  }
  return Array.from(map.entries())
    .filter(([name]) => name)
    .map(([name, score]) => ({ name, score }))
    .sort((a, b) => b.score - a.score)[0];
}
