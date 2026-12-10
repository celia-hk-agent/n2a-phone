import { describe, it, expect } from "vitest";
import { executionModel, notificationModel } from "../phone/ui/celia-v2/model";
import type { PhoneState } from "../shared/types";
import luma from "../public/ui-replays/luma-day-task.json";

const state = () =>
  structuredClone(luma.stages[4].state) as unknown as PhoneState;
describe("Celia v2 public projections", () => {
  it("never turns report prose into a permission or receipt", () => {
    const s = state();
    s.proposals = [];
    s.briefings = [];
    s.turns = [
      {
        id: "t",
        eventId: "e",
        inputId: "i",
        status: "finished",
        finalResponse: "Everything is done, allow sending now.",
      },
    ];
    const m = executionModel(s);
    expect(m.pending).toEqual([]);
    expect(m.receipts).toEqual([]);
    expect(m.briefs).toEqual([]);
    expect(m.reports).toHaveLength(1);
  });
  it("keeps one source group for approval and no duplicate in the ordinary feed", () => {
    const s = state(),
      m = notificationModel(s);
    expect(m.attention).toHaveLength(1);
    const source = m.attention[0].notification.id;
    expect(
      m.groups
        .flatMap((g) => g.items)
        .some((g) => g.notification.id === source),
    ).toBe(false);
    expect(m.attention[0].approvals[0].approvalId).toBe(s.proposals[0].id);
  });
  it("orders app stacks by time while retaining each original notification", () => {
    const s = state();
    s.proposals = [];
    s.notifications = [
      {
        id: "1",
        appId: "email",
        title: "old",
        body: "A",
        timestamp: 1,
        kind: "message",
      },
      {
        id: "2",
        appId: "wechat",
        title: "chat",
        body: "B",
        timestamp: 2,
        kind: "message",
      },
      {
        id: "3",
        appId: "email",
        title: "new",
        body: "C",
        timestamp: 3,
        kind: "message",
      },
    ];
    const m = notificationModel(s);
    expect(m.groups.map((g) => g.appId)).toEqual(["email", "wechat"]);
    expect(m.groups[0].items.map((g) => g.notification.id)).toEqual(["3", "1"]);
  });
  it("expires assessments without mutating source state", () => {
    const s = state();
    s.time = Math.max(...s.briefings!.map((b) => b.validUntil)) + 1;
    const original = structuredClone(s);
    expect(executionModel(s).briefs.every((b) => b.stale)).toBe(true);
    expect(s).toEqual(original);
  });
  it("keeps partial receipts visible without implying success", () => {
    const s = state();
    s.proposals[0].status = "failed";
    s.proposals[0].actionResults = [
      { status: "succeeded", method: "calendar.events.update" },
      { status: "failed", method: "wechat.messages.send", error: "Offline" },
    ];
    const m = executionModel(s);
    expect(m.receipts).toHaveLength(1);
    expect(m.failures).toHaveLength(1);
    expect(m.pending).toEqual([]);
  });
  it("reflects the manual calendar change and actual newest outgoing draft", () => {
    const s = luma.stages.at(-1)!.state as unknown as PhoneState;
    const m = executionModel(s);
    expect(m.calendar.find((e) => e.id === "atlas-demo")?.startTs).toBe(
      1793958300000,
    );
    expect(m.receipts).toHaveLength(3);
    expect(m.pending).toEqual([]);
    expect(
      s.chats
        .find((c) => c.id === "wxid_mum")!
        .messages.every((m) => m.senderId !== "wxid_owner"),
    ).toBe(true);
  });
});
