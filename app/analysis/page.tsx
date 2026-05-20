import { getContentMetrics, getOptimizationAdvice, leadScore, safeRate } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export default async function AnalysisPage() {
  const rows = await getContentMetrics();
  const scored = rows
    .map((row) => ({ ...row, score: leadScore(row) }))
    .sort((a, b) => b.score - a.score);
  const bestScore = scored[0];
  const bestWechat = [...rows].sort((a, b) => Number(b.wechat_adds ?? 0) - Number(a.wechat_adds ?? 0))[0];
  const bestRevenue = [...rows].sort((a, b) => Number(b.revenue ?? 0) - Number(a.revenue ?? 0))[0];
  const low = scored.filter((row) => Number(row.views ?? 0) > 0 && row.score < 30).slice(0, 5);
  const advice = await getOptimizationAdvice(rows);

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-bold">爆点分析</h1>
        <p className="mt-2 text-sm text-slate-600">系统会按私信、加微、评论、收藏、阅读、点赞计算获客评分。</p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Highlight title="获客评分最高" item={bestScore} value={bestScore ? bestScore.score.toFixed(1) : "暂无"} />
        <Highlight title="加微信最多" item={bestWechat} value={bestWechat ? Number(bestWechat.wechat_adds ?? 0) : "暂无"} />
        <Highlight title="成交金额最高" item={bestRevenue} value={bestRevenue ? `¥${Number(bestRevenue.revenue ?? 0).toFixed(2)}` : "暂无"} />
      </section>

      <section className="rounded-lg border border-line bg-white p-5 shadow-soft">
        <h2 className="text-xl font-bold">全部内容指标</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>内容</th>
                <th>平台</th>
                <th>私信率</th>
                <th>加微率</th>
                <th>成交率</th>
                <th>获客评分</th>
              </tr>
            </thead>
            <tbody>
              {scored.map((row) => (
                <tr key={row.id}>
                  <td className="font-semibold">{row.title}</td>
                  <td>{row.platform}</td>
                  <td>{(safeRate(Number(row.dms ?? 0), Number(row.views ?? 0)) * 100).toFixed(2)}%</td>
                  <td>{(safeRate(Number(row.wechat_adds ?? 0), Number(row.views ?? 0)) * 100).toFixed(2)}%</td>
                  <td>{(safeRate(Number(row.deals ?? 0), Number(row.wechat_adds ?? 0)) * 100).toFixed(2)}%</td>
                  <td>{row.score.toFixed(1)}</td>
                </tr>
              ))}
              {!scored.length ? <tr><td colSpan={6} className="text-center text-slate-500">暂无数据。</td></tr> : null}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-line bg-white p-5 shadow-soft">
          <h2 className="text-xl font-bold">低效内容</h2>
          <div className="mt-3 space-y-2">
            {low.map((row) => <p key={row.id} className="rounded-md bg-paper p-3 text-sm">{row.title} · 评分 {row.score.toFixed(1)}</p>)}
            {!low.length ? <p className="text-sm text-slate-500">暂未发现低效内容。</p> : null}
          </div>
        </div>
        <div className="rounded-lg border border-line bg-white p-5 shadow-soft">
          <h2 className="text-xl font-bold">自我优化建议</h2>
          <div className="mt-3 space-y-2 text-sm text-slate-700">
            <p>{advice.topic}</p>
            <p>{advice.title}</p>
            <p>{advice.platform}</p>
            <p>{advice.conversion}</p>
            <p>{advice.tomorrow}</p>
          </div>
        </div>
      </section>
    </div>
  );
}

function Highlight({ title, item, value }: { title: string; item?: { title: string; platform: string }; value: string | number }) {
  return (
    <div className="rounded-lg border border-line bg-white p-5 shadow-soft">
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <p className="mt-2 text-2xl font-bold text-brand">{value}</p>
      <p className="mt-2 text-sm text-slate-600">{item ? `${item.platform} · ${item.title}` : "暂无内容"}</p>
    </div>
  );
}
