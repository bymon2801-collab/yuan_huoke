import { deleteCalendarItems, updateCalendarStatus } from "@/app/actions";
import { CalendarSelectAll } from "@/components/CalendarSelectAll";
import { CopyButton } from "@/components/CopyButton";
import { calendarStatuses, platforms } from "@/lib/constants";
import { db, getDb, type CalendarItem } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ platform?: string }> }) {
  await getDb();
  const params = await searchParams;
  const platform = params.platform ?? "";
  const items = platform
    ? (db.prepare("SELECT * FROM calendar_items WHERE platform = ? ORDER BY publish_date, publish_time").all(platform) as CalendarItem[])
    : (db.prepare("SELECT * FROM calendar_items ORDER BY publish_date, publish_time").all() as CalendarItem[]);

  return (
    <div className="space-y-5">
      <section className="flex flex-col justify-between gap-3 rounded-lg border border-line bg-white p-5 shadow-soft md:flex-row md:items-center">
        <div>
          <h1 className="text-xl font-bold">内容日历</h1>
          <p className="mt-2 text-sm text-slate-600">查看每天要发布的内容，发布前可以一键复制文案。</p>
        </div>
        <form className="flex w-full gap-2 md:w-auto">
          <select name="platform" className="field" defaultValue={platform}>
            <option value="">全部平台</option>
            {platforms.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <button className="btn-secondary">筛选</button>
        </form>
      </section>

      <form id="bulk-delete-calendar" action={deleteCalendarItems} className="flex items-center justify-between rounded-lg border border-line bg-white p-4 shadow-soft">
        <p className="text-sm text-slate-600">勾选多条日历内容后，可以一次性删除。</p>
        <button className="btn-secondary">删除选中</button>
      </form>

      <section className="overflow-x-auto rounded-lg border border-line bg-white shadow-soft">
        <table className="table">
          <thead>
            <tr>
              <th className="w-12"><CalendarSelectAll /></th>
              <th>日期</th>
              <th>时间</th>
              <th>平台</th>
              <th>标题</th>
              <th>正文</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>
                  <input form="bulk-delete-calendar" name="calendarIds" type="checkbox" value={item.id} className="h-4 w-4" aria-label={`选择 ${item.title}`} />
                </td>
                <td>{item.publish_date}</td>
                <td>{item.publish_time}</td>
                <td>{item.platform}</td>
                <td className="font-semibold">{item.title}</td>
                <td className="max-w-xl whitespace-pre-wrap text-slate-600">{item.body}</td>
                <td>
                  <form action={updateCalendarStatus} className="flex gap-2">
                    <input type="hidden" name="id" value={item.id} />
                    <select name="status" className="field min-w-28" defaultValue={item.status}>
                      {calendarStatuses.map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                    <button className="btn-secondary">保存</button>
                  </form>
                </td>
                <td><CopyButton text={`${item.title}\n\n${item.body}`} /></td>
              </tr>
            ))}
            {!items.length ? (
              <tr>
                <td colSpan={8} className="text-center text-slate-500">暂无日历内容，请先到“内容生成”创建。</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
    </div>
  );
}
