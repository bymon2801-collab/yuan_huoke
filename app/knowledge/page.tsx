import Link from "next/link";
import { deleteKnowledge, saveKnowledge } from "@/app/actions";
import { knowledgeCategories } from "@/lib/constants";
import { db, getDb, type Knowledge } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function KnowledgePage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await getDb();
  const params = await searchParams;
  const items = db.prepare("SELECT * FROM knowledge ORDER BY created_at DESC").all() as Knowledge[];
  const editing = params.edit
    ? (db.prepare("SELECT * FROM knowledge WHERE id = ?").get(params.edit) as Knowledge | undefined)
    : undefined;

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <section className="rounded-lg border border-line bg-white p-5 shadow-soft">
        <h1 className="text-xl font-bold">{editing ? "编辑知识内容" : "新增知识内容"}</h1>
        <form action={saveKnowledge} className="mt-4 space-y-4">
          <input type="hidden" name="id" defaultValue={editing?.id} />
          <div>
            <label className="label">标题</label>
            <input name="title" className="field" defaultValue={editing?.title} placeholder="例如：美国站售后规则" required />
          </div>
          <div>
            <label className="label">分类</label>
            <select name="category" className="field" defaultValue={editing?.category ?? "业务介绍"}>
              {knowledgeCategories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">正文</label>
            <textarea name="body" className="field min-h-44" defaultValue={editing?.body} placeholder="把业务资料、员工手册、价格规则、客户话术写在这里" required />
          </div>
          <div className="flex gap-2">
            <button className="btn">{editing ? "保存修改" : "新增知识"}</button>
            {editing ? <Link href="/knowledge" className="btn-secondary">取消编辑</Link> : null}
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-line bg-white p-5 shadow-soft">
        <h2 className="text-xl font-bold">知识库列表</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>标题</th>
                <th>分类</th>
                <th>正文</th>
                <th>创建时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="font-semibold">{item.title}</td>
                  <td>{item.category}</td>
                  <td className="max-w-md whitespace-pre-wrap text-slate-600">{item.body}</td>
                  <td>{item.created_at}</td>
                  <td>
                    <div className="flex gap-2">
                      <Link href={`/knowledge?edit=${item.id}`} className="btn-secondary">编辑</Link>
                      <form action={deleteKnowledge}>
                        <input type="hidden" name="id" value={item.id} />
                        <button className="btn-secondary">删除</button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
              {!items.length ? (
                <tr>
                  <td colSpan={5} className="text-center text-slate-500">还没有知识内容，先在左侧新增。</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
