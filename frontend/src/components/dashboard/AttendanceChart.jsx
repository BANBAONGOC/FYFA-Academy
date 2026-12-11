import React from 'react';

export default function AttendanceChart({ data = [] }) {
  return (
    <div className="flex h-48 items-end gap-3">
      {data.map((d) => (
        <div key={d.day} className="flex flex-1 flex-col items-center gap-2">
          <span className="text-xs font-medium text-zinc-600">{d.rate}%</span>
          <div className="flex h-36 w-full items-end rounded-md bg-zinc-100">
            <div
              className="w-full rounded-md bg-brand-500 transition-all"
              style={{ height: `${d.rate}%` }}
              title={`${d.day}: ${d.rate}%`}
            />
          </div>
          <span className="text-center text-[11px] leading-tight text-zinc-500">{d.day}</span>
        </div>
      ))}
    </div>
  );
}
