/** Read-only Runtime observation contract. No execution authority. */
export type NewsStory = {
  id: string;
  title: string;
  summary: string;
  impact: string;
  sources: { name: string; url: string }[];
};
export type NewsData = {
  lists: { id: string; title: string; items: NewsStory[] }[];
  inputCount: number;
  channels: string[];
  selection: "fixture-editorial";
};
export type PortfolioData = {
  currency: string;
  positions: {
    id: string;
    name: string;
    value: number;
    previousValue: number;
    sector: string;
  }[];
  benchmarkName: string;
  chart: { label: string; value: number; benchmark: number }[];
  limit: number;
  riskSector: string;
};
export type BuildData = {
  project: string;
  environment: string;
  commit: string;
  passed: number;
  total: number;
  status: string;
  owner: string;
  artifact: string;
  next: string;
};
export type DeliveryData = {
  title: string;
  status: string;
  eta: string;
  detail: string;
  orderId: string;
  next: string;
};
export type Observation = {
  id: string;
  version: number;
  appId: string;
  title: string;
  observedAt: string;
  validUntil: string;
  provenance: "fixture";
  stale?: boolean;
} & (
  | { kind: "news"; data: NewsData }
  | { kind: "portfolio"; data: PortfolioData }
  | { kind: "build"; data: BuildData }
  | { kind: "delivery"; data: DeliveryData }
);
