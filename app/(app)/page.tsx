import Link from "next/link";
import { prisma } from "@/lib/db";
import { loadGroup } from "@/lib/data";
import { EPS, dayDiff, fmtNum, formatDate, formatShort, money, plural, waLink, waNumber } from "@/lib/format";
import { memberReminder } from "@/lib/messages";
import { CountCashButton } from "@/components/CountCash";
import { Icon } from "@/components/icons";
import { Rotation, type TurnRowView } from "@/components/Rotation";
import { Avatar, PageHead, Pill } from "@/components/ui";

export default async function OverviewPage() {
  const [{ g }, lastCount] = await Promise.all([
    loadGroup(),
    prisma.reconciliation.findFirst({ orderBy: { countedAt: "desc" }, select: { countedAt: true, difference: true } }),
  ]);
  const prev = g.week > 1 ? await prisma.snapshot.findUnique({ where: { week: g.week - 1 } }) : null;

  const change = prev ? money(g.cashHeld - Number(prev.cashHeld)) : 0;
  let countText = "Cash has not been counted yet";
  let countOk: boolean | null = null;
  if (lastCount) {
    const days = dayDiff(g.today, lastCount.countedAt);
    const diff = money(lastCount.difference);
    countOk = Math.abs(diff) < EPS;
    countText = `Counted ${days === 0 ? "today" : `${plural(days, "day")} ago`}, ` +
      (countOk ? "matched" : `GHS ${fmtNum(Math.abs(diff))} ${diff > 0 ? "over" : "short"}`);
  }

  const owing = g.rows.filter((r) => r.owing > 0).sort((a, b) => b.owing - a.owing);
  const nt = g.nextTurn;
  const paidCount = g.schedule.filter((r) => r.done).length;
  const payoutShort = !!nt && nt.funded < nt.net - EPS && nt.days != null && nt.days <= 14;
  const [whole, cents] = fmtNum(g.cashHeld).split(".");
  const rotation: TurnRowView[] = g.schedule.map((r) => {
    const part = !r.done && r.collected > 0;
    const overdue = !r.done && r.days == null;
    return {
      turn: r.index + 1, recipient: r.recipient, exited: r.exited, done: r.done, partPaid: part, isNext: r === nt, overdue,
      pct: r.pctCollected, amount: `GHS ${fmtNum(part ? r.remaining : r.net)}`, amountTone: part ? "warn" : undefined,
      foot: (part ? "left to pay · " : "") + (overdue ? `due ${formatShort(r.date)}` : formatShort(r.date)),
    };
  });

  return (
    <div className="stack">
      <PageHead title="Overview" />

      <section className="hero">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-white/75">Cash in hand</span>
          <span className="hero-chip">
            <Icon name={countOk === null ? "wallet" : countOk ? "check" : "warning"} className="size-3.5" />{countText}
          </span>
        </div>
        <div className="num mt-2 flex items-baseline gap-1.5 font-bold tracking-tight">
          <span className="text-lg text-white/70 md:text-xl">GHS</span>
          <span className="text-4xl md:text-5xl">{whole}</span>
          {cents && <span className="text-2xl text-white/70 md:text-3xl">.{cents}</span>}
        </div>
        {Math.abs(change) >= EPS && (
          <div className="mt-2 text-sm">
            <span className={`inline-flex items-center gap-1 font-semibold ${change > 0 ? "text-emerald-300" : "text-rose-300"}`}>
              <Icon name={change > 0 ? "up" : "down"} className="size-4" />
              {change > 0 ? "+" : "−"}GHS {fmtNum(Math.abs(change))} this week
            </span>
          </div>
        )}

        <div className="mt-5 grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
          <Link href="/record" className="btn border-white bg-white text-[#0a5ce0] hover:bg-white/90">
            <Icon name="add" /><span className="max-sm:hidden">Record week {Math.max(1, g.week)}</span><span className="sm:hidden">Record</span>
          </Link>
          <CountCashButton rev={g.rec.settings.rev} cashHeld={g.cashHeld}
            className="btn border-white/20 bg-white/10 text-white hover:bg-white/20" />
          <Link href="/share" className="btn border-white/20 bg-white/10 text-white hover:bg-white/20">
            <Icon name="share" /><span className="max-sm:hidden">Share update</span><span className="sm:hidden">Share</span>
          </Link>
        </div>

        <div className="mt-6 border-t border-white/15 pt-4">
          <div className="flex justify-between text-xs font-medium text-white/70">
            <span>Cycle progress</span><span>Week {g.week} of {g.weeks}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, (g.week / g.weeks) * 100)}%` }} />
          </div>
        </div>
      </section>

      {g.ended && (
        <div className="note ok">
          <Icon name="check" />
          <span>
            Cycle {g.rec.settings.cycle} {dayDiff(g.today, g.end) >= 0 ? `ended on ${formatDate(g.end)}` : "has every turn paid out"}.{" "}
            <Link href="/settings?section=Cycles" className="font-semibold underline">Start the next cycle</Link> when you are ready.
          </span>
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="card">
          <div className="section">
            <h2 className="section-title">Needs attention</h2>
            {(owing.length > 0 || payoutShort) && <Pill tone="out">{owing.length + (payoutShort ? 1 : 0)}</Pill>}
          </div>
          {owing.slice(0, 4).map((r) => (
            <div className="list-row" key={r.id}>
              <Avatar name={r.member} tone="out" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{r.member}</div>
                <div className="text-xs text-muted">{r.streak >= 2 ? `${r.streak} wks behind` : "This week"}</div>
              </div>
              <span className="num text-sm font-semibold text-out">GHS {fmtNum(r.owing)}</span>
              <a className="btn !min-h-9 !px-3 text-[13px]" href={waLink(g.member(r.id)?.phone, memberReminder(g, r.id))} target="_blank"
                rel="noopener noreferrer" title={waNumber(g.member(r.id)?.phone) ? `WhatsApp ${r.member}` : "No phone saved: pick the chat in WhatsApp"}>
                <Icon name="chat" /><span className="max-sm:sr-only">Remind</span>
              </a>
            </div>
          ))}
          {owing.length > 4 && (
            <Link href="/members" className="btn ghost mt-1 w-full">+{owing.length - 4} more on Members</Link>
          )}
          {payoutShort && (
            <div className="list-row">
              <span className="avatar muted [&_svg]:size-[18px]" aria-hidden><Icon name="calendar" /></span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{nt!.recipient}&apos;s payout</div>
                <div className="text-xs text-muted">In {plural(nt!.days!, "day")}</div>
              </div>
              <span className="num text-sm font-semibold text-warn">GHS {fmtNum(nt!.net - nt!.funded)} short</span>
            </div>
          )}
          {!owing.length && !payoutShort && (
            <div className="flex flex-col items-center gap-2 py-6 text-center">
              <span className="grid size-11 place-items-center rounded-full bg-in-soft text-in [&_svg]:size-6"><Icon name="check" /></span>
              <div className="text-sm font-semibold">All clear</div>
              <div className="caption">Nothing needs attention right now.</div>
            </div>
          )}
        </section>

        <Rotation rows={rotation} paid={paidCount} />
      </div>
    </div>
  );
}
