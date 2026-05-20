"use client";

export function CalendarSelectAll() {
  function toggleAll(event: React.ChangeEvent<HTMLInputElement>) {
    document
      .querySelectorAll<HTMLInputElement>('input[name="calendarIds"]')
      .forEach((checkbox) => {
        checkbox.checked = event.currentTarget.checked;
      });
  }

  return <input type="checkbox" className="h-4 w-4" aria-label="全选日历内容" onChange={toggleAll} />;
}
