import React from "react";

export type MenstrualCyclePhase = "Menstrual" | "Follicular" | "Ovulation" | "Luteal";

export interface MenstrualCycleEvent {
  date: string; // YYYY-MM-DD
  phase: MenstrualCyclePhase;
}

interface MenstrualCycleCalendarProps {
  events: MenstrualCycleEvent[];
  month: number; // 0-indexed (0 = January)
  year: number;
}

const PHASE_META: Record<MenstrualCyclePhase, { color: string; label: string; abbreviation: string }> = {
  Menstrual: { color: "#ef4444", label: "Menstrual", abbreviation: "M" },
  Follicular: { color: "#38bdf8", label: "Follicular", abbreviation: "F" },
  Ovulation: { color: "#fbbf24", label: "Ovulation", abbreviation: "O" },
  Luteal: { color: "#a78bfa", label: "Luteal", abbreviation: "L" },
};

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

export const MenstrualCycleCalendar: React.FC<MenstrualCycleCalendarProps> = ({ events, month, year }) => {
  const dayCount = getDaysInMonth(year, month);
  const startDay = new Date(year, month, 1).getDay();
  const today = new Date();

  const eventMap = new Map<string, MenstrualCyclePhase>();
  events.forEach((event) => {
    eventMap.set(event.date, event.phase);
  });

  const heading = new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }).format(
    new Date(year, month)
  );

  const cells: Array<{ day?: number; phase?: MenstrualCyclePhase }> = [];
  for (let idx = 0; idx < startDay; idx += 1) {
    cells.push({});
  }
  for (let day = 1; day <= dayCount; day += 1) {
    const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    cells.push({ day, phase: eventMap.get(dateKey) });
  }

  const isCurrentMonthToday = today.getFullYear() === year && today.getMonth() === month;

  const dayLabels = ["S", "M", "T", "W", "T", "F", "S"];

  return (
    <section className="cycle-calendar" aria-label="Menstrual cycle calendar">
      <header className="cycle-calendar__header">
        <div>
          <h4 className="cycle-calendar__title">Cycle Tracker</h4>
          <p className="cycle-calendar__subtitle">{heading}</p>
        </div>
      </header>

      <div className="cycle-calendar__dayrow">
        {dayLabels.map((label) => (
          <span key={label} className="cycle-calendar__dayname">
            {label}
          </span>
        ))}
      </div>

      <div className="cycle-calendar__grid">
        {cells.map((cell, idx) => {
          if (!cell.day) {
            return (
              <div key={`empty-${idx}`} className="cycle-calendar__cell cycle-calendar__cell--empty" aria-hidden="true"></div>
            );
          }

          const phase = cell.phase;
          const meta = phase ? PHASE_META[phase] : undefined;
          const isToday = isCurrentMonthToday && today.getDate() === cell.day;

          return (
            <div
              key={`${year}-${month}-${cell.day}`}
              className={`cycle-calendar__cell${phase ? " cycle-calendar__cell--phase" : ""}${
                isToday ? " cycle-calendar__cell--today" : ""
              }`}
              aria-label={phase ? `${cell.day} ${heading}, ${meta?.label}` : `${cell.day} ${heading}`}
            >
              <span
                className="cycle-calendar__circle"
                style={{
                  backgroundColor: meta ? meta.color : "rgba(255, 255, 255, 0.08)",
                  color: meta ? "#ffffff" : "rgba(255, 255, 255, 0.78)",
                }}
              >
                {cell.day}
              </span>
            </div>
          );
        })}
      </div>

      <div className="cycle-calendar__legend cycle-calendar__legend--footer" role="list">
        {(Object.keys(PHASE_META) as MenstrualCyclePhase[]).map((phase) => (
          <span key={phase} className="cycle-calendar__legend-item" role="listitem">
            <span className="cycle-calendar__legend-swatch" style={{ backgroundColor: PHASE_META[phase].color }}></span>
            {PHASE_META[phase].label}
          </span>
        ))}
      </div>

    </section>
  );
};
