"use client";

import { useMemo, useState, useSyncExternalStore } from "react";

function subscribeYear() { return () => {}; }
function getYear() { return new Date().getFullYear(); }
function getServerYear() { return null; }

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function daysInMonth(month: number, year: number) {
  if (!month) return 31;
  if (!year) return 31;
  return new Date(year, month, 0).getDate();
}

export function DateOfBirthField({ name = "dob" }: { name?: string }) {
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const maxYear = useSyncExternalStore(subscribeYear, getYear, getServerYear);

  const years = useMemo(
    () =>
      maxYear
        ? Array.from({ length: 100 }, (_, i) => maxYear - i)
        : [],
    [maxYear],
  );
  const days = useMemo(
    () =>
      Array.from(
        { length: daysInMonth(Number(month), Number(year)) },
        (_, i) => i + 1,
      ),
    [month, year],
  );

  const iso =
    day && month && year
      ? `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`
      : "";

  return (
    <div>
      <span className="mb-1.5 block text-xs text-muted">Date of birth</span>
      <div className="grid grid-cols-[1fr_1.25fr_1fr] gap-2">
        <Select
          aria-label="Day"
          required
          value={day}
          onChange={(e) => setDay(e.target.value)}
        >
          <option value="">Day</option>
          {days.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </Select>
        <Select
          aria-label="Month"
          required
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        >
          <option value="">Month</option>
          {MONTHS.map((label, i) => (
            <option key={label} value={i + 1}>{label}</option>
          ))}
        </Select>
        <Select
          aria-label="Year"
          required
          value={year}
          onChange={(e) => setYear(e.target.value)}
          disabled={!maxYear}
        >
          <option value="">Year</option>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </Select>
      </div>
      <input type="hidden" name={name} value={iso} />
    </div>
  );
}

function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`w-full appearance-none rounded-xl border border-outline bg-control px-3 py-2.5 text-sm shadow-sm outline-none transition focus:border-outline-strong focus:bg-control-hover ${props.className ?? ""}`}
    />
  );
}
