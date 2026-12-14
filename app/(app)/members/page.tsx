import { loadGroup } from "@/lib/data";
import { EPS, fmtNum, plural } from "@/lib/format";
import type { Group, MemberRec } from "@/lib/model";
import { namedPayments } from "@/lib/view";
import { MemberGrid, type GridRow } from "@/components/MemberGrid";
import { PageHead } from "@/components/ui";

function cell(g: Group, m: MemberRec, w: number) {
  const amt = g.paidAmount(m, w), tgt = g.weekly(m);
  const extra = (w % 4 === 0 && w !== g.weeks ? " end" : "") + (w === g.week ? " now" : "");
  let cls = "", tip = "not due yet";
  if (!g.liable(m, w) && amt <= 0) [cls, tip] = ["exempt", "not owed"];
  else if (amt >= tgt - EPS) [cls, tip] = ["paid", `paid GHS ${fmtNum(amt)}`];
  else if (amt > 0) [cls, tip] = ["part", `GHS ${fmtNum(amt)} of ${fmtNum(tgt)}`];
  else if (w <= g.week) [cls, tip] = ["owed", "not paid"];
  return { cls: cls + extra, tip };
}

export default async function MembersPage() {
  const { g } = await loadGroup();
  const active = g.rows.filter((r) => !r.exited).length;
  const rows: GridRow[] = g.rows.map((r, i) => {
    const m = g.members[i];
    return {
      id: m.id, name: m.name, tone: r.owing > 0 ? "out" : r.exited ? "muted" : undefined,
      sub: `GHS ${fmtNum(r.weekly)} a week${r.exited && r.exitWeek ? ` · left wk ${r.exitWeek}` : ""}`,
      status: r.owing > 0 ? { tone: "out", text: `GHS ${fmtNum(r.owing)}` } : r.exited ? { tone: "neutral", text: "Left" } : { tone: "in", text: "Up to date" },
      cells: Array.from({ length: g.weeks }, (_, w) => cell(g, m, w + 1)),
      paidTotal: r.paidTotal, owing: r.owing, collects: g.schedule[i].dateS, turn: g.schedule[i].turn, pool: g.schedule[i].net,
    };
  });

  return (
    <div className="stack">
      <PageHead title="Members" sub={plural(active, "active member")} />
      <section className="card">
        <div className="legend">
          <span><i className="bg-in" />Paid</span>
          <span><i className="wk part !h-2.5" />Part</span>
          <span><i className="wk owed !h-2.5" />Owed</span>
          <span><i className="outline-2 outline-offset-1 outline-brand" />This week</span>
        </div>
        <MemberGrid rows={rows} weeks={g.weeks} n={g.n} cur={g.week ? Math.floor((g.week - 1) / 4) : -1} payments={namedPayments(g)} />
        <p className="caption mt-3">Tap a member to see their payments.</p>
      </section>
    </div>
  );
}
