"use client";
import { useState } from "react";
import { Icon } from "./icons";
import { Bar, Pill } from "./ui";

export type TurnRowView = {
  turn: number; recipient: string; exited: boolean; done: boolean; partPaid: boolean; isNext: boolean; overdue: boolean;
  pct: number; amount: string; amountTone?: "warn"; foot: string;
};

const SHOW = 3;

/** Payout order. Shows the next few turns; the rest (paid and later ones) open with "Show all". */
export function Rotation({ rows, paid }: { rows: TurnRowView[]; paid: number }) {
  const [all, setAll] = useState(false);
  const start = Math.max(0, rows.findIndex((r) => !r.done));
  const visible = all ? rows : rows.slice(start, start + SHOW);
  const hidden = rows.length - visible.length;
  return (
    <section className="card">
      <div className="section">
        <h2 className="section-title">Rotation</h2>
        <span className="section-aside">{paid} of {rows.length} paid</span>
      </div>
      <ol className="m-0 grid list-none gap-0 p-0">
        {visible.map((r) => (
          <li key={r.turn} className={`list-row ${r.isNext ? "-mx-2 rounded-xl bg-brand-soft/60 px-2" : ""}`}>
            <span className={`grid size-9 flex-none place-items-center rounded-full text-[13px] font-bold ${r.done ? "bg-in-soft text-in" : r.isNext ? "bg-brand text-on-brand" : "bg-fill text-muted"}`}>
              {r.done ? <Icon name="check" className="size-[18px]" /> : r.turn}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold">{r.recipient}{r.exited && " (left)"}</span>
                {r.done ? <Pill tone="in">Paid</Pill> : r.partPaid ? <Pill tone="warn">Part paid</Pill> : r.isNext ? <Pill tone="accent">Next</Pill> : null}
              </div>
              {!r.done && <div className="mt-1.5"><Bar pct={r.pct} label={`${r.recipient} collected`} /></div>}
            </div>
            <div className="flex-none text-right">
              <div className={`num text-sm font-semibold${r.amountTone === "warn" ? " text-warn" : ""}`}>{r.amount}</div>
              <div className={`text-xs ${r.overdue ? "font-semibold text-out" : "text-muted"}`}>{r.foot}</div>
            </div>
          </li>
        ))}
      </ol>
      {(hidden > 0 || all) && (
        <button type="button" className="btn ghost mt-1 w-full" onClick={() => setAll(!all)}>
          {all ? "Show less" : `Show all ${rows.length} turns`}
        </button>
      )}
    </section>
  );
}
