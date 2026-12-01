import type { PhoneState } from "../../shared/types";
import * as TimeService from "../../os/TimeService";

type ExpiringFact = { stale?: boolean; validUntil?: string | number };

/** The Runtime clock and service invalidation govern presentation, never host time. */
export function isStale(fact: ExpiringFact, now: number): boolean {
  if (fact.stale) return true;
  // Earlier Runtime snapshots did not carry expiry. Preserve that compatibility.
  if (fact.validUntil === undefined || fact.validUntil === null) return false;
  const expiry = typeof fact.validUntil === "number"
    ? fact.validUntil : TimeService.parseToTimestamp(fact.validUntil);
  return !Number.isFinite(expiry) || now >= expiry;
}

function partition<T extends ExpiringFact>(rows: T[], now: number) {
  const all = rows.map(row => ({ ...row, stale: isStale(row, now) }));
  return {
    all,
    current: all.filter(row => !row.stale),
    historical: all.filter(row => row.stale),
  };
}

/** A read-only projection: history, receipts and source records are never removed. */
export function presentationFacts(state: PhoneState) {
  return {
    briefings: partition(state.briefings ?? [], state.time),
    observations: partition(state.observations ?? [], state.time),
  };
}
