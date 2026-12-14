"use client";
import { useState } from "react";
import { fmtNum } from "@/lib/format";
import type { PaymentView } from "@/lib/view";
import { Dialog } from "./Dialog";
import { Avatar, Pill } from "./ui";

export type GridRow = {
  id: string; name: string; sub: string; tone?: "out" | "muted"; status: { tone: "in" | "out" | "neutral"; text: string };
  cells: { cls: string; tip: string }[]; paidTotal: number; owing: number; collects: string; turn: string; pool: number;
};

/** The contribution grid. Tap a member to see their payments in a sheet. */
export function MemberGrid({ rows, weeks, n, cur, payments }: { rows: GridRow[]; weeks: number; n: number; cur: number; payments: PaymentView[] }) {
  const [open, setOpen] = useState<GridRow | null>(null);
  const mine = open ? payments.filter((p) => p.memberId === open.id) : [];
  return (
    <>
      <div className="mrow head">
        <div />
        <div className="scale" style={{ gridTemplateColumns: `repeat(${n},1fr)` }}>
          {Array.from({ length: n }, (_, i) => <span key={i} className={i === cur ? "on" : ""}>T{i + 1}</span>)}
        </div>
        <div />
      </div>
      {rows.map((r) => (
        <button type="button" key={r.id} onClick={() => setOpen(r)} aria-label={`${r.name}: see payments`}
          className="mrow w-full cursor-pointer border-x-0 border-t-0 bg-transparent font-[inherit] text-ink px-0 text-left transition-opacity active:opacity-60">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={r.name} tone={r.tone} />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{r.name}</div>
              <div className="truncate text-xs text-muted">{r.sub}</div>
            </div>
          </div>
          <div className="strip" style={{ gridTemplateColumns: `repeat(${weeks},1fr)` }}>
            {r.cells.map((c, w) => <i key={w} className={`wk ${c.cls}`} title={`Week ${w + 1}: ${c.tip}`} />)}
          </div>
          <div className="mstat"><span className={`pill ${r.status.tone}`}>{r.status.text}</span></div>
        </button>
      ))}

      <Dialog open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ""}>
        {open && (
          <>
            <div className="grid grid-cols-3 gap-2 rounded-[12px] bg-surface p-3">
              <div className="min-w-0"><div className="text-xs text-muted">Paid</div><div className="num truncate font-bold">GHS {fmtNum(open.paidTotal)}</div></div>
              <div className="min-w-0"><div className="text-xs text-muted">Owing</div><div className={`num truncate font-bold${open.owing > 0 ? " text-out" : ""}`}>GHS {fmtNum(open.owing)}</div></div>
              <div className="min-w-0"><div className="text-xs text-muted">Collects</div><div className="truncate font-bold">{open.collects}</div></div>
            </div>
            <p className="caption">{open.turn} · pool GHS {fmtNum(open.pool)}</p>
            {mine.length ? (
              <ul className="m-0 grid list-none gap-0 rounded-[12px] bg-surface px-3 py-0 text-ink">
                {mine.map((p) => (
                  <li key={p.id} className="list-row">
                    <span className="grid size-9 flex-none place-items-center rounded-xl bg-fill text-xs font-bold text-muted">W{p.week}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <span className={p.status === "REVERSED" ? "text-muted line-through" : ""}>Week {p.week}</span>
                        {p.status === "REVERSED" && <Pill tone="out">Reversed</Pill>}
                      </div>
                      <div className="truncate text-xs text-muted">{[p.method, p.paidOn].filter(Boolean).join(" · ")}</div>
                    </div>
                    <span className={`num text-sm font-semibold ${p.status === "REVERSED" ? "text-muted line-through" : "text-in"}`}>+GHS {fmtNum(p.amount)}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="caption">No payments yet.</p>}
          </>
        )}
      </Dialog>
    </>
  );
}
