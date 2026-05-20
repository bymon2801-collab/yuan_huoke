import { saveMetrics } from "@/app/actions";
import { customerTypes } from "@/lib/constants";
import { db, getDb, type ContentWithMetric } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function DataPage({ searchParams }: { searchParams: Promise<{ contentId?: string }> }) {
  await getDb();
  const params = await searchParams;
  const contents = db
    .prepare(
      `SELECT c.*, m.views, m.likes, m.favorites, m.comments, m.dms, m.wechat_adds, m.deals, m.revenue, m.customer_type, m.notes
       FROM contents c LEFT JOIN metrics m ON m.content_id = c.id
       ORDER BY c.created_at DESC`
    )
    .all() as ContentWithMetric[];
  const selected = contents.find((item) => String(item.id) === params.contentId) ?? contents[0];

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <section className="rounded-lg border border-line bg-white p-5 shadow-soft">
        <h1 className="text-xl font-bold">选择内容</h1>
        <div className="mt-4 space-y-2">
          {contents.map((item) => (
            <a key={item.id} href={`/data?contentId=${item.id}`} className="block rounded-md border border-line bg-paper px-3 py-2 text-sm hover:border-brand">
              <b>{item.platform}</b> · {item.title}
            </a>
          ))}
          {!contents.length ? <p className="text-sm text-slate-500">暂无内容，请先生成内容。</p> : null}
        </div>
      </section>

      <section className="rounded-lg border border-line bg-white p-5 shadow-soft">
        <h2 className="text-xl font-bold">数据录入</h2>
        {selected ? (
          <form action={saveMetrics} className="mt-5 grid gap-4 md:grid-cols-3">
            <input type="hidden" name="contentId" value={selected.id} />
            <div className="md:col-span-3 rounded-md bg-paper p-3 text-sm">
              <b>{selected.title}</b>
              <p className="mt-1 text-slate-600">{selected.platform} · {selected.topic}</p>
            </div>
            {([
              ["阅读量/播放量", "views", selected.views],
              ["点赞数", "likes", selected.likes],
              ["收藏数", "favorites", selected.favorites],
              ["评论数", "comments", selected.comments],
              ["私信数", "dms", selected.dms],
              ["加微信数", "wechatAdds", selected.wechat_adds],
              ["成交数", "deals", selected.deals],
              ["成交金额", "revenue", selected.revenue]
            ] as Array<[string, string, number | undefined]>).map(([label, name, defaultValue]) => (
              <div key={name}>
                <label className="label">{label}</label>
                <input name={name} type="number" min="0" step={name === "revenue" ? "0.01" : "1"} className="field" defaultValue={Number(defaultValue ?? 0)} />
              </div>
            ))}
            <div>
              <label className="label">客户类型</label>
              <select name="customerType" className="field" defaultValue={selected.customer_type ?? "未知"}>
                {customerTypes.map((type) => <option key={type}>{type}</option>)}
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="label">备注</label>
              <textarea name="notes" className="field min-h-28" defaultValue={selected.notes ?? ""} />
            </div>
            <div className="md:col-span-3">
              <button className="btn">保存数据</button>
            </div>
          </form>
        ) : (
          <p className="mt-4 text-sm text-slate-500">请先到“内容生成”创建内容。</p>
        )}
      </section>
    </div>
  );
}
