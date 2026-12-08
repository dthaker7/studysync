"use client";

import { useState } from "react";
import { saveAvailability } from "@/app/availability/actions";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const hours = Array.from({ length: 14 }, (_, index) => index + 9);
export const suggestedAvailability = ["0-19", "0-20", "1-20", "1-21", "2-19", "3-20", "3-21", "5-10", "5-11", "6-10", "6-11", "6-14"];

export function AvailabilityGrid({ initialSlots = suggestedAvailability }: { initialSlots?: string[] }) {
  const [selected, setSelected] = useState(() => new Set(initialSlots));
  const toggle = (key: string) => setSelected((current) => {
    const next = new Set(current);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });
  const slots = [...selected].map((key) => { const [day, hour] = key.split("-").map(Number); return { day, hour }; });

  return (
    <form action={saveAvailability} className="availability-form">
      <input type="hidden" name="slots" value={JSON.stringify(slots)} />
      <div className="availability-grid" role="grid" aria-label="Weekly availability">
        <span />{days.map((day) => <strong key={day}>{day}</strong>)}
        {hours.map((hour) => (
          <div className="availability-row" key={hour}>
            <span>{hour > 12 ? hour - 12 : hour} {hour >= 12 ? "PM" : "AM"}</span>
            {days.map((_, day) => { const key = `${day}-${hour}`; return <button aria-label={`${days[day]} at ${hour}:00`} aria-pressed={selected.has(key)} className={selected.has(key) ? "selected" : ""} key={key} onClick={() => toggle(key)} type="button" />; })}
          </div>
        ))}
      </div>
      <aside className="availability-summary"><b>{selected.size} hrs</b><span>selected per week</span><p>Choose at least four hours for better matches.</p><button className="button" type="submit">Save &amp; find groups</button></aside>
    </form>
  );
}
