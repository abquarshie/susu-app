import { loadGroup } from "@/lib/data";
import { exportHistory, exportOnboarding, exportReminder, exportWeekly, memberReminder } from "@/lib/messages";
import { fmtNum } from "@/lib/format";
import { SharePanel, type Message } from "@/components/SharePanel";
import { PageHead } from "@/components/ui";

export default async function SharePage() {
  const { g } = await loadGroup();
  const wk = `W${g.week}`;
  const phone = (id: string) => g.member(id)?.phone ?? "";
  const messages: Message[] = [
    { group: "Weekly update", label: "Weekly update", text: exportWeekly(g), file: `Susu_Weekly_update_${wk}.txt` },
    { group: "Payment reminder", label: "Payment reminder", text: exportReminder(g), file: `Susu_Payment_reminder_${wk}.txt` },
    ...g.rows.filter((r) => r.owing > 0).map((r) => ({
      group: "Personal reminder", label: `${r.member} · GHS ${fmtNum(r.owing)}${phone(r.id) ? "" : " · no phone saved"}`,
      text: memberReminder(g, r.id), file: `Reminder_${r.member.replace(/\W+/g, "_")}_${wk}.txt`, phone: phone(r.id), to: r.member,
    })),
    { group: "Onboarding details", label: "Onboarding details", text: exportOnboarding(g), file: `Susu_Onboarding_details_${wk}.txt` },
    { group: "Contribution history", label: "Contribution history", text: exportHistory(g), file: `Susu_Contribution_history_${wk}.txt` },
  ];
  return (
    <div className="stack">
      <PageHead title="Share" />
      <SharePanel messages={messages} />
    </div>
  );
}
