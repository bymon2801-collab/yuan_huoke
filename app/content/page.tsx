import { generateContent } from "@/app/actions";
import { contentSkills, platforms } from "@/lib/constants";
import { db, getDb, today, type Content } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ContentPage() {
  await getDb();
  const contents = db.prepare("SELECT * FROM contents ORDER BY created_at DESC LIMIT 20").all() as Content[];

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-line bg-white p-5 shadow-soft">
        <h1 className="text-xl font-bold">内容生成</h1>
        <p className="mt-2 text-sm text-slate-600">第一版使用模拟生成，会读取知识库内容，并自动做敏感词替换提示。</p>
        <form action={generateContent} className="mt-5 grid gap-4 md:grid-cols-6">
          <div>
            <label className="label">平台</label>
            <select name="platform" className="field">
              {platforms.map((platform) => (
                <option key={platform}>{platform}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">内容主题</label>
            <input name="topic" className="field" placeholder="例如：亚马逊直评 / 新品快速冷启动" required />
          </div>
          <div>
            <label className="label">生成技能</label>
            <select name="skill" className="field" defaultValue="亚马逊评价业务">
              {contentSkills.map((skill) => (
                <option key={skill}>{skill}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">数量</label>
            <input name="count" type="number" min="1" max="20" defaultValue="3" className="field" />
          </div>
          <div>
            <label className="label">起始日期</label>
            <input name="startDate" type="date" defaultValue={today()} className="field" />
          </div>
          <div>
            <label className="label">发布时间</label>
            <input name="publishTime" type="time" defaultValue="10:00" className="field" />
          </div>
          <div className="md:col-span-6">
            <button className="btn">生成内容并加入日历</button>
          </div>
        </form>
      </section>

      <section className="grid gap-4">
        <h2 className="text-xl font-bold">最近生成内容</h2>
        {contents.map((item) => {
          const replacements = JSON.parse(item.replaced_words || "[]") as { from: string; to: string }[];
          return (
            <article key={item.id} className="rounded-lg border border-line bg-white p-5 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-coral">{item.platform} · {item.topic}</p>
                  <h3 className="mt-1 text-lg font-bold">{item.title}</h3>
                </div>
                <span className="rounded-md bg-paper px-2 py-1 text-xs text-slate-600">{item.tags}</span>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{item.body}</p>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <div className="rounded-md bg-paper p-3 text-sm"><b>封面标题：</b>{item.cover_title}</div>
                <div className="rounded-md bg-paper p-3 text-sm"><b>评论回复：</b>{item.comment_reply}</div>
                <div className="rounded-md bg-paper p-3 text-sm"><b>私信引导：</b>{item.dm_script}</div>
              </div>
              {replacements.length ? (
                <div className="mt-4 rounded-md border border-coral/30 bg-coral/10 p-3 text-sm text-ink">
                  敏感词已替换：
                  {replacements.map((hit) => (
                    <span key={hit.from} className="ml-2 rounded bg-white px-2 py-1 text-coral">{hit.from} → {hit.to}</span>
                  ))}
                </div>
              ) : null}
            </article>
          );
        })}
      </section>
    </div>
  );
}
