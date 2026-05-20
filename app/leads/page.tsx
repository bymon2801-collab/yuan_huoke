import Link from "next/link";
import { deleteLead, saveLead } from "@/app/actions";
import { customerTypes, leadTags, platforms } from "@/lib/constants";
import { db, getDb, type Lead } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ edit?: string; platform?: string; customerType?: string; deal?: string }> }) {
  await getDb();
  const params = await searchParams;
  const filters: string[] = [];
  const args: string[] = [];
  if (params.platform) {
    filters.push("source_platform = ?");
    args.push(params.platform);
  }
  if (params.customerType) {
    filters.push("customer_type = ?");
    args.push(params.customerType);
  }
  if (params.deal === "yes") filters.push("deal_amount > 0");
  if (params.deal === "no") filters.push("deal_amount = 0");

  const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
  const leads = db.prepare(`SELECT * FROM leads ${where} ORDER BY created_at DESC`).all(...args) as Lead[];
  const editing = params.edit ? (db.prepare("SELECT * FROM leads WHERE id = ?").get(params.edit) as Lead | undefined) : undefined;
  const selectedTags = new Set((editing?.tags ?? "").split(",").filter(Boolean));

  return (
    <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
      <section className="rounded-lg border border-line bg-white p-5 shadow-soft">
        <h1 className="text-xl font-bold">{editing ? "编辑线索" : "新增线索"}</h1>
        <form action={saveLead} className="mt-4 grid gap-4">
          <input type="hidden" name="id" defaultValue={editing?.id} />
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="label">来源平台</label>
              <select name="sourcePlatform" className="field" defaultValue={editing?.source_platform ?? "朋友圈"}>
                {platforms.map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>
            <div>
              <label className="label">客户昵称</label>
              <input name="nickname" className="field" defaultValue={editing?.nickname} required />
            </div>
            <div>
              <label className="label">客户类型</label>
              <select name="customerType" className="field" defaultValue={editing?.customer_type ?? "未知"}>
                {customerTypes.map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>
            <div>
              <label className="label">站点</label>
              <input name="site" className="field" defaultValue={editing?.site} placeholder="例如：美国站" />
            </div>
          </div>
          <div>
            <label className="label">需求</label>
            <textarea name="need" className="field min-h-24" defaultValue={editing?.need} />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="flex items-center gap-2 rounded-md border border-line bg-paper px-3 py-2 text-sm">
              <input name="addedWechat" type="checkbox" className="h-4 w-4" defaultChecked={Boolean(editing?.added_wechat)} />
              是否加微信
            </label>
            <div>
              <label className="label">跟进人</label>
              <input name="owner" className="field" defaultValue={editing?.owner} />
            </div>
            <div>
              <label className="label">成交金额</label>
              <input name="dealAmount" type="number" min="0" step="0.01" className="field" defaultValue={editing?.deal_amount ?? 0} />
            </div>
          </div>
          <div>
            <label className="label">客户标签</label>
            <div className="grid grid-cols-2 gap-2">
              {leadTags.map((tag) => (
                <label key={tag} className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm">
                  <input name="tags" type="checkbox" value={tag} className="h-4 w-4" defaultChecked={selectedTags.has(tag)} />
                  {tag}
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="label">备注</label>
            <textarea name="notes" className="field min-h-24" defaultValue={editing?.notes} />
          </div>
          <div className="flex gap-2">
            <button className="btn">{editing ? "保存线索" : "新增线索"}</button>
            {editing ? <Link href="/leads" className="btn-secondary">取消编辑</Link> : null}
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-line bg-white p-5 shadow-soft">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <h2 className="text-xl font-bold">线索列表</h2>
          <form className="grid gap-2 md:grid-cols-4">
            <select name="platform" className="field" defaultValue={params.platform ?? ""}>
              <option value="">全部平台</option>
              {platforms.map((item) => <option key={item}>{item}</option>)}
            </select>
            <select name="customerType" className="field" defaultValue={params.customerType ?? ""}>
              <option value="">全部类型</option>
              {customerTypes.map((item) => <option key={item}>{item}</option>)}
            </select>
            <select name="deal" className="field" defaultValue={params.deal ?? ""}>
              <option value="">是否成交</option>
              <option value="yes">已成交</option>
              <option value="no">未成交</option>
            </select>
            <button className="btn-secondary">筛选</button>
          </form>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>平台</th>
                <th>昵称</th>
                <th>类型</th>
                <th>需求</th>
                <th>加微信</th>
                <th>成交金额</th>
                <th>标签</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <tr key={lead.id}>
                  <td>{lead.source_platform}</td>
                  <td className="font-semibold">{lead.nickname}</td>
                  <td>{lead.customer_type}</td>
                  <td className="max-w-xs">{lead.need}</td>
                  <td>{lead.added_wechat ? "是" : "否"}</td>
                  <td>¥{Number(lead.deal_amount).toFixed(2)}</td>
                  <td>{lead.tags}</td>
                  <td>
                    <div className="flex gap-2">
                      <Link href={`/leads?edit=${lead.id}`} className="btn-secondary">编辑</Link>
                      <form action={deleteLead}>
                        <input type="hidden" name="id" value={lead.id} />
                        <button className="btn-secondary">删除</button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
              {!leads.length ? <tr><td colSpan={8} className="text-center text-slate-500">暂无线索。</td></tr> : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
