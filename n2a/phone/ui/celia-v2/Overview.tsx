import React, { useEffect, useState } from "react";
import {
  Settings2,
  ChevronRight,
  ArrowUpRight,
  CalendarDays,
  Briefcase,
  House,
  Plane,
  Sparkles,
  Globe,
  Check,
  Clock3,
} from "lucide-react";
import type { Briefing } from "../../../shared/types";
import { useBridge } from "../../mobile/bridge";
import { closeActionBoard, useActionBoard } from "../../mobile/boardState";
import { openAssistant } from "../../mobile/assistantState";
import { useV2Preferences } from "./preferences";
import { useKeyboard } from "../../../os/keyboard/useKeyboard";
import { BackDispatcher } from "../../../os/BackDispatcher";
import { CeliaApprovalV2 } from "./Approval";
import {
  Status,
  Composer,
  Back,
  useFormat,
  useSourceNavigation,
} from "./shared";
import { useV2Strings } from "./res/strings";
import { executionModel } from "./model";
import { travelView } from "../celia-v1/model";
import { presentCeliaAction } from "../celia-v1/actionPreview";
import { useReadingPosition } from "./continuity";

export function CeliaOverviewV2() {
  const c = useV2Strings(),
    f = useFormat(),
    navigate = useSourceNavigation();
  const { state } = useBridge(),
    open = useActionBoard((s) => s.open),
    { height } = useKeyboard();
  const { compact, hidden, modules } = useV2Preferences();
  const [settings, setSettings] = useState(false),
    [detail, setDetail] = useState<string>();
  const reading = useReadingPosition(
    `${state?.runId}:overview:${settings ? "settings" : (detail ?? "main")}`,
    open && !!state,
  );
  useEffect(
    () =>
      BackDispatcher.register(
        "celia.v2.detail",
        () => {
          if (!open || (!detail && !settings)) return false;
          setDetail(undefined);
          setSettings(false);
          return true;
        },
        950,
      ),
    [open, detail, settings],
  );
  if (!state || !open) return null;
  const m = executionModel(state),
    travel = travelView(state);
  const travelStatus = (value: string) =>
    ({
      ticketed: c.ticketed,
      disrupted: c.disrupted,
      confirmed: c.confirmed,
      cancelled: c.cancelled,
      processing: c.processing,
      pending_payment: c.pendingPayment,
      paid: c.paid,
    })[value] ?? c.unverified;
  const amount = (n: number) =>
    hidden
      ? "••••"
      : new Intl.NumberFormat(f.locale, {
          style: "currency",
          currency: "CNY",
          maximumFractionDigits: 0,
        }).format(n);
  const current = m.briefs.find((b) => b.key === detail),
    p = state.proposals.find((p) => "proposal:" + p.id === detail);
  function source(ref: Briefing["sources"][number]) {
    if (ref.kind === "proposal") {
      setDetail("proposal:" + ref.id);
      return;
    }
    if (ref.kind === "calendar") {
      navigate("calendar");
      return;
    }
    if (ref.kind === "email") {
      navigate("email", "/message/" + encodeURIComponent(ref.id));
      return;
    }
    const n = state!.notifications.find((n) => n.id === ref.id);
    if (n?.appId && n.appId !== "assistant")
      navigate(
        n.appId,
        n.appId === "wechat" && n.wxid
          ? "/chat/" + encodeURIComponent(n.wxid)
          : n.appId === "email" && n.sourceMessageId
            ? "/message/" + encodeURIComponent(n.sourceMessageId)
            : undefined,
      );
  }
  function sourceTitle(ref: Briefing["sources"][number]) {
    return ref.kind === "calendar"
      ? state!.calendarEvents?.find((e) => e.id === ref.id)?.title
      : ref.kind === "email"
        ? state!.emails.find((e) => e.id === ref.id)?.subject
        : ref.kind === "proposal"
          ? state!.proposals.find((p) => p.id === ref.id)?.summary
          : state!.notifications.find((n) => n.id === ref.id)?.title;
  }
  const briefCard = (b: Briefing) => (
    <button
      className={"v2-brief" + (b.stale ? " is-stale" : "")}
      key={b.key}
      onClick={() => setDetail(b.key)}
    >
      <small>
        {b.title}
      </small>
      {b.stale && <span className="v2-warning">{c.updating}</span>}
      <strong>{b.conclusion}</strong>
      {!compact && <p>{b.next}</p>}
      <span className="v2-brief-meta">
        {c.analysis} · {f.time(b.updatedAt)}
        <ChevronRight size={13} />
      </span>
    </button>
  );
  return (
    <section
      className={"v2-surface v2-overview" + (compact ? " is-compact" : "")}
      style={{ bottom: height }}
      data-status-bar-foreground="light"
      data-navigation-bar-foreground="light"
    >
      <Status time={state.time} />
      <div
        ref={reading}
        className="v2-scroll"
        data-scroll-container="celia.overview"
        data-scroll-direction="vertical"
      >
        <header className="v2-heading">
          <Back
            onClick={() => {
              if (detail || settings) {
                setDetail(undefined);
                setSettings(false);
              } else closeActionBoard();
            }}
          />
          <span>
            {settings
              ? c.settings
              : detail
                ? (current?.title ??
                  (detail === "receipts"
                    ? c.approved
                    : detail === "activity"
                      ? c.activity
                      : detail === "travel"
                        ? c.travel
                        : (p?.summary ?? c.overview)))
                : f.date(state.time)}
          </span>
          <button
            className="v2-icon"
            aria-label={c.settings}
            onClick={() => {
              setDetail(undefined);
              setSettings(!settings);
            }}
          >
            <Settings2 size={18} />
          </button>
        </header>
        {settings ? (
          <section className="v2-glass v2-settings">
            <label>
              {c.density}
              <select
                value={compact ? "compact" : "full"}
                onChange={(e) =>
                  useV2Preferences.setState({
                    compact: e.target.value === "compact",
                  })
                }
              >
                <option value="full">{c.full}</option>
                <option value="compact">{c.compact}</option>
              </select>
            </label>
            <label>
              {c.hideMoney}
              <input
                type="checkbox"
                checked={hidden}
                onChange={(e) =>
                  useV2Preferences.setState({ hidden: e.target.checked })
                }
              />
            </label>
            <h3>{c.modules}</h3>
            {(Object.keys(modules) as (keyof typeof modules)[]).map((key) => (
              <label key={key}>
                {c[key]}
                <input
                  type="checkbox"
                  checked={modules[key]}
                  onChange={(e) =>
                    useV2Preferences.setState({
                      modules: { ...modules, [key]: e.target.checked },
                    })
                  }
                />
              </label>
            ))}
          </section>
        ) : detail ? (
          <div className="v2-detail">
            {current && (
              <section className="v2-glass">
                <span className="v2-eyebrow">
                  {c.analysis} · {f.time(current.updatedAt)}
                </span>
                <h2>{current.conclusion}</h2>
                {current.stale && <p className="v2-warning">{c.stale}</p>}
                <h3>{c.facts}</h3>
                <p>{current.basis}</p>
                <h3>{c.next}</h3>
                <p>{current.next}</p>
                {current.followupId &&
                  m.followups.find((v) => v.id === current.followupId) && (
                    <p className="v2-followup">
                      <Clock3 size={14} />
                      {c.nextCheck} ·{" "}
                      {f.time(
                        m.followups.find((v) => v.id === current.followupId)!
                          .dueAt,
                      )}
                    </p>
                  )}
                <h3>{c.sources}</h3>
                {current.sources.map((ref) => (
                  <button
                    className="v2-source-link"
                    key={ref.kind + ref.id}
                    onClick={() => source(ref)}
                  >
                    {sourceTitle(ref) ?? ref.id}
                    <ArrowUpRight size={14} />
                  </button>
                ))}
              </section>
            )}
            {p && (
              <div className="v2-glass">
                <CeliaApprovalV2 approvalId={p.id} />
              </div>
            )}
            {detail === "receipts" && (
              <section className="v2-glass">
                <h2>{c.approved}</h2>
                <p className="v2-muted">{c.receiptHint}</p>
                {m.receipts.map((p) => (
                  <details key={p.id}>
                    <summary>
                      {p.status === "failed" ? "!" : "✓"} {p.summary}
                    </summary>
                    {p.actionResults.map((a, i) => (
                      <div className="v2-receipt" key={i}>
                        <small>
                          {a.status === "succeeded" ? c.done : c.failed}
                        </small>
                        <p>
                          {a.method && a.params
                            ? presentCeliaAction(
                                { method: a.method, params: a.params },
                                state,
                                c,
                              ).body
                            : (a.error ?? c.noEvidence)}
                        </p>
                      </div>
                    ))}
                  </details>
                ))}
              </section>
            )}
            {detail === "activity" && (
              <section className="v2-glass">
                <h2>{c.activity}</h2>
                {m.active.map((t) => (
                  <p key={t.id}>
                    {state.inbox.find((i) => i.id === t.inputId)?.content ??
                      c.working}
                  </p>
                ))}
                {m.followups.map((v) => (
                  <p key={v.id}>
                    {f.time(v.dueAt)} · {v.reason}
                  </p>
                ))}
                {m.reports.map((t) => (
                  <details key={t.id}>
                    <summary>
                      {f.time(t.finishedAt ?? state.time)} · {c.report}
                    </summary>
                    <p>{t.finalResponse}</p>
                  </details>
                ))}
                {!m.active.length &&
                  !m.followups.length &&
                  !m.reports.length && <p>{c.quiet}</p>}
              </section>
            )}
            {detail === "travel" && travel && (
              <section className="v2-glass">
                <h2>{c.travel}</h2>
                {travel.flights.map((o) => (
                  <div key={o.id}>
                    <small>{o.id}</small>
                    {o.segments?.map((s, i) => (
                      <div className="v2-route" key={i}>
                        <b>{s.from}</b>
                        <span>→</span>
                        <b>{s.to}</b>
                        <p>
                          {s.departureAt.slice(0, 16).replace("T", " ")} ·{" "}
                          {travelStatus(s.status)}
                        </p>
                      </div>
                    ))}
                  </div>
                ))}
                {travel.changes.map((v) => (
                  <p key={v.id}>{c.reissuePending}</p>
                ))}
                {travel.hotels.map((o) => (
                  <div className="v2-receipt" key={o.id}>
                    <h3>{o.hotelName}</h3>
                    <p>
                      {o.checkIn}—{o.checkOut}
                    </p>
                    <strong>{amount(o.amount)}</strong>
                    <small> · {travelStatus(o.status)}</small>
                  </div>
                ))}
                {travel.refunds.map((r) => (
                  <p key={r.id}>
                    {r.received ? c.received : c.refundPending} ·{" "}
                    {amount(r.amount)}
                  </p>
                ))}
              </section>
            )}
          </div>
        ) : (
          <>
            {!!m.pending.length && (
              <details className="v2-glass v2-overview-now">
                <summary>
                  <span>
                    {c.now} · {m.pending.length} {c.attention}
                  </span>
                  <ChevronRight size={15} />
                </summary>
                {m.pending.map((p) => (
                  <CeliaApprovalV2 key={p.id} approvalId={p.id} />
                ))}
              </details>
            )}
            <div className="v2-grid">
              {modules.following &&
                !!m.briefs.filter((b) => b.domain === "following").length && (
                  <section className="v2-glass v2-wide">
                    <header>
                      <Globe size={16} />
                      <h2>{c.following}</h2>
                    </header>
                    {m.briefs
                      .filter((b) => b.domain === "following")
                      .map(briefCard)}
                  </section>
                )}
              {modules.work &&
                (m.briefs.some((b) => b.domain === "work") ||
                  m.pending.length > 0) && (
                  <section className="v2-glass v2-wide">
                    <header>
                      <Briefcase size={16} />
                      <h2>{c.work}</h2>
                    </header>
                    {m.briefs.filter((b) => b.domain === "work").map(briefCard)}
                    {!m.briefs.some((b) => b.domain === "work") &&
                      m.pending.slice(0, compact ? 1 : 3).map((p) => (
                        <button
                          className="v2-brief"
                          key={p.id}
                          onClick={() => setDetail("proposal:" + p.id)}
                        >
                          <strong>{p.summary}</strong>
                          <span className="v2-brief-meta">
                            {c.pending}
                            <ChevronRight size={13} />
                          </span>
                        </button>
                      ))}
                  </section>
                )}
              {modules.life && m.briefs.some((b) => b.domain === "life") && (
                <section className="v2-glass">
                  <header>
                    <House size={16} />
                    <h2>{c.life}</h2>
                  </header>
                  {m.briefs.filter((b) => b.domain === "life").map(briefCard)}
                </section>
              )}
              {modules.agenda && !!m.calendar.length && (
                <section
                  className={
                    "v2-glass" +
                    (!(
                      modules.life && m.briefs.some((b) => b.domain === "life")
                    )
                      ? " v2-wide"
                      : "")
                  }
                >
                  <header>
                    <CalendarDays size={16} />
                    <h2>{c.agenda}</h2>
                  </header>
                  <button
                    className="v2-agenda"
                    aria-label={c.openCalendar}
                    onClick={() => navigate("calendar")}
                  >
                    {m.calendar.slice(0, compact ? 2 : 4).map((e) => (
                      <span key={e.id}>
                        <time>{f.time(e.startTs)}</time>
                        <b>{e.title}</b>
                      </span>
                    ))}
                  </button>
                </section>
              )}
              {modules.travel && travel && (
                <button
                  className="v2-glass v2-travel-card v2-wide"
                  onClick={() => setDetail("travel")}
                >
                  <header>
                    <Plane size={16} />
                    <h2>{c.travel}</h2>
                    <ChevronRight size={14} />
                  </header>
                  {travel.flights.slice(0, 1).map((o) => (
                    <div className="v2-route" key={o.id}>
                      <b>{o.segments?.[0]?.from}</b>
                      <span>→</span>
                      <b>{o.segments?.[0]?.to}</b>
                    </div>
                  ))}
                  <p>
                    {travel.changes.length
                      ? c.reissuePending
                      : travel.flights.some((o) => o.status === "disrupted")
                        ? c.disrupted
                        : travel.flights.length
                          ? travelStatus(travel.flights[0].status)
                          : c.unverified}
                  </p>
                  <small>
                    {travel.hotels
                      .filter((o) => o.status !== "cancelled")
                      .map((o) => o.hotelName + " · " + travelStatus(o.status))
                      .join(" · ")}
                  </small>
                  {travel.refunds.map((r) => (
                    <p key={r.id}>
                      {r.received ? c.received : c.refundPending} ·{" "}
                      {amount(r.amount)}
                    </p>
                  ))}
                </button>
              )}
              {!!m.receipts.length && (
                <button
                  className="v2-glass v2-wide v2-result"
                  onClick={() => setDetail("receipts")}
                >
                  <Check size={17} />
                  <div>
                    <strong>
                      {m.receipts.length} {c.finished}
                    </strong>
                    <p>{m.receipts.at(-1)?.summary}</p>
                    {!!m.failures.length && (
                      <small className="v2-warning">{c.failed}</small>
                    )}
                  </div>
                  <ChevronRight size={14} />
                </button>
              )}
              {modules.activity && (
                <button
                  className="v2-glass v2-wide v2-result"
                  onClick={() => setDetail("activity")}
                >
                  <Sparkles size={18} />
                  <div>
                    <strong>{c.activity}</strong>
                    <p>
                      {m.active.length
                        ? `${m.active.length} ${c.running}`
                        : m.followups.length
                          ? `${f.time(m.followups[0].dueAt)} · ${m.followups[0].reason}`
                          : m.reports.length
                            ? `${m.reports.length} · ${c.reports}`
                            : c.quiet}
                    </p>
                  </div>
                  <ChevronRight size={14} />
                </button>
              )}
            </div>
            {!m.briefs.length &&
              !m.pending.length &&
              !m.calendar.length &&
              !travel && (
                <button className="v2-empty" onClick={openAssistant}>
                  {c.hello}
                  <br />
                  {c.quiet}
                </button>
              )}
          </>
        )}
      </div>
      <Composer />
    </section>
  );
}
