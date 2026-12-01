import { presentationFacts } from "../freshness";
import type { PhoneState } from "../../../shared/types";
import { projectNotifications } from "../../mobile/notifications";
import { groupNotifications } from "../../../os/utils/groupNotifications";

/** Preserve real source linkage; then order App groups by their latest arrival. */
export function notificationModel(state: PhoneState, approvingId?: string) {
  const rows = groupNotifications(
    projectNotifications(state, approvingId),
    state.proposals,
  );
  const attention = rows.filter(
    (g) => g.approvals.length || g.notification.approvalId,
  );
  const rest = rows.filter((g) => !attention.includes(g));
  const groups = new Map<string, typeof rows>();
  for (const row of rest) {
    const key = row.notification.appId ?? "assistant";
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return {
    attention,
    groups: [...groups]
      .map(([appId, items]) => ({ appId, items }))
      .sort(
        (a, b) =>
          b.items[0].notification.timestamp - a.items[0].notification.timestamp,
      ),
  };
}

/** Execution status is derived from receipts, never from report wording. */
export function executionModel(state: PhoneState) {
  const facts = presentationFacts(state);
  return {
    pending: state.proposals.filter((p) => p.status === "pending"),
    active: state.turns.filter((t) => ["queued", "running"].includes(t.status)),
    receipts: state.proposals.filter((p) => p.actionResults.length > 0),
    failures: state.proposals.filter((p) => p.status === "failed"),
    followups: (state.followups ?? []).filter((f) => f.status === "scheduled"),
    reports: state.turns.filter(
      (t) => t.finalResponse && t.status === "finished",
    ),
    briefs: facts.briefings.all,
    currentBriefs: facts.briefings.current,
    historicalBriefs: facts.briefings.historical,
    calendar: [...(state.calendarEvents ?? [])]
      .filter((e) => e.endTs >= state.time)
      .sort((a, b) => a.startTs - b.startTs),
  };
}
