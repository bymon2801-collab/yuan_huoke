export function TrendBars({ data, field, suffix = "" }: { data: Record<string, string | number>[]; field: string; suffix?: string }) {
  const max = Math.max(...data.map((item) => Number(item[field] ?? 0)), 1);

  return (
    <div className="flex h-44 items-end gap-3 border-b border-line pt-4">
      {data.map((item) => {
        const value = Number(item[field] ?? 0);
        return (
          <div key={`${item.day}-${field}`} className="flex flex-1 flex-col items-center gap-2">
            <div className="text-xs text-slate-500">{value}{suffix}</div>
            <div className="w-full rounded-t-md bg-coral" style={{ height: `${Math.max((value / max) * 120, value ? 8 : 2)}px` }} />
            <div className="text-xs text-slate-500">{item.day}</div>
          </div>
        );
      })}
    </div>
  );
}
