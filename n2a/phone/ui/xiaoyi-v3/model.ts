import { presentationFacts } from "../freshness";
import * as TimeService from "../../../os/TimeService";
import type { FeishuChat } from '../../../apps/Feishu/types';
import type { PhoneState } from "../../../shared/types";
import type { Observation, PortfolioData } from "../../../shared/sourceTypes";
export type { NewsData, NewsStory, PortfolioData } from "../../../shared/sourceTypes";
/** Current widgets omit expired facts; detail routes explicitly opt into history. */
export function domains(state: PhoneState, scope: "current" | "all" = "current") {
  const rows = presentationFacts(state).observations[scope]
    .sort((a, b) => TimeService.parseToTimestamp(b.observedAt) - TimeService.parseToTimestamp(a.observedAt));
  return {
    news: rows.find(
      (r): r is Observation & { kind: "news"; stale: boolean } => r.kind === "news",
    ),
    portfolio: rows.find(
      (r): r is Observation & { kind: "portfolio"; stale: boolean } => r.kind === "portfolio",
    ),
    build: rows.find(
      (r): r is Observation & { kind: "build"; stale: boolean } => r.kind === "build",
    ),
    delivery: rows.find(
      (r): r is Observation & { kind: "delivery"; stale: boolean } => r.kind === "delivery",
    ),
  };
}
/** Absolute profit and attribution from fixed source values, never model arithmetic. */
export function portfolioFacts(d: PortfolioData) {
  const value = d.positions.reduce((s, p) => s + p.value, 0),
    previous = d.positions.reduce((s, p) => s + p.previousValue, 0),
    profit = value - previous,
    exposure = value
      ? d.positions
          .filter((p) => p.sector === d.riskSector)
          .reduce((s, p) => s + p.value, 0) / value
      : 0;
  return {
    value,
    profit,
    change: previous ? profit / previous : 0,
    exposure,
    remaining: d.limit - exposure,
    contributors: d.positions
      .map((p) => ({ ...p, profit: p.value - p.previousValue }))
      .sort((a, b) => Math.abs(b.profit) - Math.abs(a.profit)),
  };
}
export function chartPoints(
  points: PortfolioData["chart"],
  key: "value" | "benchmark",
) {
  const values = points.flatMap((p) => [p.value, p.benchmark]),
    min = Math.min(...values),
    span = Math.max(...values) - min || 1;
  return points
    .map(
      (p, i) =>
        `${(i / (points.length - 1 || 1)) * 250},${42 - ((p[key] - min) / span) * 36}`,
    )
    .join(" ");
}

/** Feishu belongs to main's shared phoneApps snapshot, not a UI-owned copy. */
export function feishuChats(state: PhoneState): FeishuChat[] {
  const chats = state.phoneApps?.feishu?.chats;
  return Array.isArray(chats) ? chats : [];
}
