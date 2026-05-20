import { getContentMetrics, getOptimizationAdvice, leadScore } from "@/lib/analytics";
import { db, getDb, today } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  await getDb();
  const day = today();
  const published = db
    .prepare("SELECT COUNT(*) AS count FROM calendar_items WHERE publish_date = ? AND status IN ('已发布', '已复盘')")
    .get(day) as { count: number };
  const allRows = await getContentMetrics();
  const rows = allRows.filter((row) => row.created_at.slice(0, 10) === day);
  const totalViews = sum(rows, "views");
  const totalDms = sum(rows, "dms");
  const totalWechat = sum(rows, "wechat_adds");
  const totalRevenue = sum(rows, "revenue");
  const sorted = rows.map((row) => ({ ...row, score: leadScore(row) })).sort((a, b) => b.score - a.score);
  const best = sorted[0];
  const low = sorted.find((row) => Number(row.views ?? 0) > 0 && row.score < 30);
  const advice = await getOptimizationAdvice(allRows);

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-line bg-white p-5 shadow-soft">
        <h1 className="text-2xl font-bold">每日复盘报告</h1>
        <p className="mt-2 text-sm text-slate-600">日期：{day}</p>
      </section>

      <section className="grid gap-4 md:grid-cols-5">
        <Card label="今日发布数量" value={published.count} />
        <Card label="今日总阅读量" value={totalViews} />
        <Card label="今日私信数" value={totalDms} />
        <Card label="今日加微信数" value={totalWechat} />
        <Card label="今日成交金额" value={`¥${totalRevenue.toFixed(2)}`} />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-line bg-white p-5 shadow-soft">
          <h2 className="text-xl font-bold">今日爆款内容</h2>
          <p className="mt-3 text-sm text-slate-700">
            {best ? `${best.platform} · ${best.title}，获客评分 ${best.score.toFixed(1)}。` : "今日暂无可复盘内容。"}
          </p>
        </div>
        <div className="rounded-lg border border-line bg-white p-5 shadow-soft">
          <h2 className="text-xl font-bold">今日低效内容</h2>
          <p className="mt-3 text-sm text-slate-700">
            {low ? `${low.platform} · ${low.title}，建议调整标题钩子和私信引导。` : "今日暂未发现明显低效内容。"}
          </p>
        </div>
      </section>

      <section className="rounded-lg border border-line bg-white p-5 shadow-soft">
        <h2 className="text-xl font-bold">明日优化建议</h2>
        <div className="mt-3 space-y-2 text-sm text-slate-700">
          <p>{advice.topic}</p>
          <p>{advice.platform}</p>
          <p>{advice.conversion}</p>
          <p>{advice.tomorrow}</p>
        </div>
      </section>
    </div>
  );
}

function Card({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-line bg-white p-4 shadow-soft">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-xl font-bold">{value}</p>
    </div>
  );
}

function sum<T>(rows: T[], key: keyof T) {
  return rows.reduce((total, row) => total + Number(row[key] ?? 0), 0);
}
