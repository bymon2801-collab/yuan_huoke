import { StatCard } from "@/components/StatCard";
import { TrendBars } from "@/components/TrendBars";
import { getDashboardStats } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const stats = await getDashboardStats();

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-bold">首页看板</h1>
        <p className="mt-2 text-sm text-slate-600">每天先看这里：生成了多少内容、待发布多少、加微信和成交情况如何。</p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="今日生成内容数量" value={stats.todayGenerated} />
        <StatCard label="今日待发布数量" value={stats.todayPending} />
        <StatCard label="今日加微信数量" value={stats.todayWechat} />
        <StatCard label="今日成交金额" value={`¥${stats.todayRevenue.toFixed(2)}`} />
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <StatCard label="本周高效平台" value={stats.bestPlatform} hint="按近7天加微信数量判断" />
        <StatCard label="本周高效选题" value={stats.bestTopic} hint="按近7天加微信数量判断" />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-line bg-white p-5 shadow-soft">
          <h2 className="font-semibold">最近7天内容获客趋势</h2>
          <TrendBars data={stats.trend} field="wechat_adds" />
        </div>
        <div className="rounded-lg border border-line bg-white p-5 shadow-soft">
          <h2 className="font-semibold">最近7天成交金额趋势</h2>
          <TrendBars data={stats.trend} field="revenue" />
        </div>
      </section>
    </div>
  );
}
