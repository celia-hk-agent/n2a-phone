import {briefingRoute,notificationInsights} from './notificationInsights';
import { presentationFacts } from "../freshness";
import type { Observation } from "../../../shared/sourceTypes";
import {feishuChats} from './model';
import React, { useEffect, useState } from "react";
import {
  Globe,
  Briefcase,
  Shield,
  House,
  CalendarDays,
  Sparkles,
  ChevronRight,
  Plane,
  Building2,
  ReceiptText,
} from "lucide-react";
import { useBridge } from "../../mobile/bridge";
import type { PhoneState } from "../../../shared/types";
import { useActionBoard } from "../../mobile/boardState";
import { BackDispatcher } from "../../../os/BackDispatcher";
import { useReadingPosition } from "../celia-v2/continuity";
import { executionModel } from "../celia-v2/model";
import { travelView } from "../celia-v1/model";
import {
  Surface,
  Heading,
  Composer,
  Close,
  AppBadge,
  useFormat,
  useSourceNavigation,
} from "./shared";
import { useXStrings } from "./res/strings";
import { useXPreferences, moduleKeys } from "./preferences";
import { useXNavigation, pushX, backX } from "./navigation";
import { ApprovalLine, ApprovalRow, ApprovalDetail } from "./Approval";
import {
  domains,
  portfolioFacts,
  chartPoints,
  type NewsData,
  type NewsStory,
  type PortfolioData,
} from "./model";
import * as TimeService from "../../../os/TimeService";

// Keep the existing overview suggestion selection shared with its detail entry.
function overviewWorkProposal(state: PhoneState) {
  const model = executionModel(state);
  const sources = model.currentBriefs.filter((brief) => brief.domain === "work").flatMap((brief) => brief.sources);
  return model.pending.find((proposal) => sources.some((source) =>
    source.kind === "proposal" && source.id === proposal.id ||
    source.kind === "notification" && source.id === proposal.sourceNotificationId,
  ));
}

export function XiaoyiOverview() {
  const route = useXNavigation((s) => s.stack.at(-1));
  const c = useXStrings(),
    f = useFormat(),
    { state } = useBridge(),
    open = useActionBoard((s) => s.open),
    prefs = useXPreferences(),
    reading = useReadingPosition(`${state?.runId}:xy-overview`, open);
  if (!state) return null;
  const d = domains(state),
    m = executionModel(state),
    history = domains(state, "all"),
    work = m.currentBriefs.filter((b) => b.domain === "work"),
    life = m.currentBriefs.find((b) => ["life", "travel"].includes(b.domain)),
    trip = travelView(state),
    newsLists = d.news?.data.lists.filter(list => list.items.length > 0) ?? [];
  const travelStatus = (value: string) =>
    value === "cancelled" ? c.cancelled : (c.statuses as Record<string, string>)[value] ?? c.unverified;
  const travelHeadline = trip?.changes.length
    ? c.reissuePending
    : trip?.flights.some((o) => o.status === "disrupted")
      ? c.disrupted
      : trip?.flights[0]
        ? travelStatus(trip.flights[0].status)
        : trip?.refunds[0]
          ? trip.refunds[0].received
            ? c.received
            : c.refundPending
          : trip?.hotels[0]
            ? travelStatus(trip.hotels[0].status)
            : undefined;
  const activityCounts = [
    m.active.length && `${m.active.length} ${c.running}`,
    m.pending.length && `${m.pending.length} ${c.pending}`,
    m.receipts.length && `${m.receipts.length} ${c.finished}`,
    m.followups.length && `${m.followups.length} ${c.waiting}`,
  ]
    .filter(Boolean)
    .join(" · ");
  const money = (n: number) =>
    prefs.hidden
      ? "••••"
      : new Intl.NumberFormat(f.locale, {
          style: "currency",
          currency: d.portfolio?.data.currency ?? "CNY",
          maximumFractionDigits: 0,
        }).format(n);
  const travelMoney = (n: number) =>
    prefs.hidden
      ? "••••"
      : new Intl.NumberFormat(f.locale, {
          style: "currency",
          currency: "CNY",
          maximumFractionDigits: 0,
        }).format(n);
  const finances = d.portfolio && portfolioFacts(d.portfolio.data);
  const workProposal = overviewWorkProposal(state);
  const compactDomains = [
    { id: "following", label: c.following, icon: <Globe size={13} />, summary: newsLists[0]?.items[0]?.title, historical: !!history.news?.stale },
    { id: "work", label: c.work, icon: <Briefcase size={13} />, summary: work[0]?.conclusion ?? d.build?.data.status ?? workProposal?.summary, historical: !!history.build || m.historicalBriefs.some(b => b.domain === "work") },
    { id: "finance", label: c.finance, icon: <Shield size={13} />, summary: finances ? `${money(finances.value)} · ${finances.change >= 0 ? "+" : ""}${(finances.change * 100).toFixed(2)}%` : undefined, historical: !!history.portfolio },
    { id: "life", label: c.life, icon: <House size={13} />, summary: life?.conclusion ?? d.delivery?.data.status ?? travelHeadline, historical: !!history.delivery || m.historicalBriefs.some(b => ["life", "travel"].includes(b.domain)) },
    { id: "agenda", label: c.agenda, icon: <CalendarDays size={13} />, summary: m.calendar[0] ? `${f.time(m.calendar[0].startTs)} ${m.calendar[0].title}` : undefined, historical: false },
    { id: "activity", label: c.background, icon: <Sparkles size={13} />, summary: d.build?.data.status ?? (activityCounts || undefined), historical: false },
  ] as const;
  return (
    <Surface kind="overview" active={open} resident>
      <div className="xy-content" inert={!!route}>
        <div
          className="xy-scroll"
          ref={reading}
          data-scroll-container="xiaoyi.overview"
          data-scroll-direction="vertical"
        >
          <section
            className={
              "home-page hub-page native-hub strategy-hub " +
              (prefs.compact ? "xy-compact" : "")
            }
          >
            <Heading overview onSettings={() => pushX("settings")} />
            {prefs.compact ? <div className="domain-grid xy-compact-domains">
              {compactDomains.filter(domain => prefs.modules[domain.id]).map(domain => <article
                key={domain.id} data-domain={domain.id} data-content-state={domain.summary ? "current" : domain.historical ? "historical" : "empty"}
                className="domain-card refractive">
                <button className="domain-main" onClick={() => pushX(domain.id)}>
                  <span className="domain-label">{domain.icon}<b>{domain.label}</b></span>
                  <span className="xy-compact-summary">{domain.summary ?? (domain.historical ? c.historyPending : c.domainEmpty[domain.id].title)}</span>
                  <ChevronRight size={12} />
                </button>
              </article>)}
            </div> : <div className="domain-grid">
              {prefs.modules.following && !newsLists.length && (
                <DomainPlaceholder route="following" label={c.following} icon={<Globe size={13} />} className="briefing-widget" historical={!!history.news?.stale} />
              )}
              {prefs.modules.following && newsLists.length > 0 && (
                <article data-domain="following" data-content-state="current" className="domain-card briefing-widget refractive">
                  <button
                    className="domain-main"
                    onClick={() => pushX("following")}
                  >
                    <span className="domain-label">
                      <Globe size={13} />
                      <b>{c.following}</b>
                      <small>{c.newsAll} ›</small>
                    </span>
                    <div className="brief-widget-tops">
                      {newsLists.slice(0, 3).map((g) => (
                        <span className="brief-widget-top" key={g.id}>
                          <small>
                            {g.title}
                            <span>01</span>
                          </small>
                          <b>{g.items[0]?.title}</b>
                        </span>
                      ))}
                    </div>
                  </button>
                </article>
              )}
              {prefs.modules.work && !work.length && !d.build && !workProposal && (
                  <DomainPlaceholder route="work" label={c.work} icon={<Briefcase size={13} />} className="native-work" historical={!!history.build || m.historicalBriefs.some(b => b.domain === "work")} />
                )}
              {prefs.modules.work &&
                (work.length > 0 || d.build || workProposal) && (
                  <article data-domain="work" data-content-state="current" className="domain-card native-work refractive">
                    <button
                      className="domain-main"
                      onClick={() => pushX("work")}
                    >
                      <span className="domain-label">
                        <Briefcase size={13} />
                        <b>{c.work}</b>
                        <ChevronRight size={12} />
                      </span>
                      <h3>
                        {work[0]?.title ??
                          d.build?.data.project ??
                          c.workHeadline}
                      </h3>
                      <p className="hub-conclusion">
                        {work[0]?.conclusion ??
                          d.build?.data.status ??
                          workProposal?.summary}
                      </p>
                      {!prefs.compact && (
                        <>
                          <small className="hub-context">
                            {work[0]?.next ?? d.build?.data.next}
                          </small>
                          {d.build && (
                            <div className="xy-test-result">
                              <div>
                                <i
                                  style={{
                                    width:
                                      (100 * d.build.data.passed) /
                                        d.build.data.total +
                                      "%",
                                  }}
                                />
                              </div>
                              <small>
                                {d.build.data.passed}/{d.build.data.total} ·{" "}
                                {d.build.data.environment}
                              </small>
                            </div>
                          )}
                        </>
                      )}
                    </button>
                  </article>
                )}
              {prefs.modules.finance && !d.portfolio && (
                <DomainPlaceholder route="finance" label={c.finance} icon={<Shield size={13} />} className="native-finance" historical={!!history.portfolio} />
              )}
              {prefs.modules.finance && d.portfolio && finances && (
                <article data-domain="finance" data-content-state="current" className="domain-card native-finance finance-card refractive">
                  <div className="finance-card-header">
                    <button
                      className="finance-open"
                      onClick={() => pushX("finance")}
                    >
                      <span className="domain-label">
                        <Shield size={13} />
                        <b>{c.finance}</b>
                      </span>
                    </button>
                    <button
                      className="asset-toggle"
                      onClick={() =>
                        useXPreferences.setState({ hidden: !prefs.hidden })
                      }
                    >
                      {prefs.hidden ? c.showMoney : c.hideMoney}
                    </button>
                  </div>
                  <button
                    className="domain-main"
                    onClick={() => pushX("finance")}
                  >
                    <div className="finance-value">
                      {money(finances.value)}
                      <span>
                        {finances.change >= 0 ? "+" : ""}
                        {(finances.change * 100).toFixed(2)}%{" "}
                        <small>{c.today}</small>
                      </span>
                    </div>
                    {!prefs.compact && (
                      <>
                        <FinanceChart data={d.portfolio.data} />
                        <div className="chart-caption">
                          <span>
                            {d.portfolio.data.chart[0]?.label}—
                            {d.portfolio.data.chart.at(-1)?.label}
                          </span>
                          <span>
                            {c.benchmark} {d.portfolio.data.benchmarkName}
                          </span>
                        </div>
                      </>
                    )}
                    <p className="hub-conclusion">
                      {m.currentBriefs.find((b) => b.domain === "finance")
                        ?.conclusion ??
                        `${d.portfolio.data.riskSector} ${(finances.exposure * 100).toFixed(0)}% / ${(d.portfolio.data.limit * 100).toFixed(0)}%`}
                    </p>
                  </button>
                </article>
              )}
              {prefs.modules.life && !life && !d.delivery && !travelHeadline && (
                  <DomainPlaceholder route="life" label={c.life} icon={<House size={13} />} className="native-life" historical={!!history.delivery || m.historicalBriefs.some(b => ["life", "travel"].includes(b.domain))} />
                )}
              {prefs.modules.life &&
                (life || d.delivery ||
                  (trip &&
                    (trip.flights.length > 0 ||
                      trip.hotels.length > 0 ||
                      trip.refunds.length > 0 ||
                      trip.changes.length > 0))) && (
                  <article data-domain="life" data-content-state="current" className="domain-card native-life refractive">
                    <button
                      className="domain-main"
                      onClick={() => pushX("life")}
                    >
                      <span className="domain-label">
                        <House size={13} />
                        <b>{c.life}</b>
                        <ChevronRight size={12} />
                      </span>
                      {d.delivery && !prefs.compact && (
                        <div className="arrival">
                          {f.time(
                            TimeService.parseToTimestamp(d.delivery.data.eta),
                          )}
                          <small>{d.delivery.data.title}</small>
                        </div>
                      )}
                      <p className="hub-conclusion">
                        {life?.conclusion ??
                          d.delivery?.data.status ??
                          travelHeadline}
                      </p>
                      {!prefs.compact && (
                        <>
                          {(life?.next ?? d.delivery?.data.next) && (
                            <small className="hub-context">
                              {life?.next ?? d.delivery?.data.next}
                            </small>
                          )}
                          {!!trip?.flights[0]?.segments?.[0] && (
                            <small className="hub-context">
                              {trip.flights[0].segments[0].from} →{" "}
                              {trip.flights[0].segments[0].to}
                            </small>
                          )}
                          {!!trip?.hotels.length && (
                            <small className="hub-context">
                              {trip.hotels
                                .filter((hotel) => hotel.status !== "cancelled")
                                .map((hotel) => hotel.hotelName)
                                .filter(Boolean)
                                .join(" · ")}
                            </small>
                          )}
                          {!!trip?.refunds.length && (
                            <small className="hub-context">
                              {trip.refunds
                                .map(
                                  (refund) =>
                                    `${refund.received ? c.received : c.refundPending} · ${travelMoney(refund.amount)}`,
                                )
                                .join(" · ")}
                            </small>
                          )}
                        </>
                      )}
                    </button>
                  </article>
                )}
              {prefs.modules.agenda && m.calendar.length === 0 && (
                <DomainPlaceholder route="agenda" label={c.agenda} icon={<CalendarDays size={13} />} className="native-calendar" />
              )}
              {prefs.modules.agenda && m.calendar.length > 0 && (
                <article data-domain="agenda" data-content-state="current" className="domain-card native-calendar calendar-card refractive">
                  <button
                    className="xy-card-open"
                    onClick={() => pushX("agenda")}
                  >
                    <span className="domain-label">
                      <CalendarDays size={13} />
                      <b>{c.agenda}</b>
                      <ChevronRight size={12} />
                    </span>
                    <div className="calendar-list">
                      {m.calendar.slice(0, prefs.compact ? 1 : 3).map((e) => (
                        <div className="calendar-item" key={e.id}>
                          <time>{f.time(e.startTs)}</time>
                          <span>
                            <b>{e.title}</b>
                            {!prefs.compact && (
                              <small>{e.location || f.time(e.endTs)}</small>
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  </button>
                </article>
              )}
              {prefs.modules.activity && (
                <article data-domain="activity" data-content-state={d.build || activityCounts ? "current" : "empty"} className="domain-card native-agents agents-card refractive">
                  <button
                    className="domain-main"
                    onClick={() => pushX("activity")}
                  >
                    <span className="domain-label">
                      <Sparkles size={13} />
                      <b>{c.background}</b>
                      <ChevronRight size={12} />
                    </span>
                    <h3>
                      {d.build?.data.status ?? (activityCounts || c.domainEmpty.activity.title)}
                    </h3>
                    {d.build?.data.next && (
                      <small className="hub-source-line">{d.build.data.next}</small>
                    )}
                  </button>
                </article>
              )}
            </div>}
          </section>
        </div>
        {open&&<Composer />}
      </div>
      {open&&<DetailLayer />}
    </Surface>
  );
}
function FinanceChart({ data }: { data: PortfolioData }) {
  const c = useXStrings();
  return (
    <svg
      className="finance-chart"
      viewBox="0 0 250 48"
      preserveAspectRatio="none"
      role="img"
      aria-label={c.finance + " · " + data.benchmarkName}
    >
      <path d="M0 44H250" stroke="#ffffff30" strokeDasharray="2 3" />
      <polyline
        points={chartPoints(data.chart, "benchmark")}
        fill="none"
        stroke="#dbe3ef"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      <polyline
        points={chartPoints(data.chart, "value")}
        fill="none"
        stroke="#a0f1d6"
        strokeWidth="2"
      />
    </svg>
  );
}
function Panel({ children }: { children: React.ReactNode }) {
  return <section className="glass-panel refractive">{children}</section>;
}
function NewsList({ data }: { data: NewsData }) {
  const c = useXStrings(),
    [expanded, setExpanded] = useState<string[]>([]);
  return (
    <>
      <p className="sheet-intro">
        {c.newsFixture} · {data.lists.reduce((n, g) => n + g.items.length, 0)}{" "}
        {c.selectedStories}
        <br />
        {data.channels.slice(0, 4).join(" · ")} · {data.channels.length}{" "}
        {c.sources}
      </p>
      {data.lists.map((g) => (
        <section className="brief-news-group glass-panel refractive" key={g.id}>
          <header>
            <h3>{g.title}</h3>
            <span>{g.items.length}</span>
          </header>
          {g.items.slice(0, expanded.includes(g.id) ? 10 : 3).map((n, i) => (
            <button
              className="brief-news-row"
              key={n.id}
              onClick={() => pushX("story:" + n.id)}
            >
              <span className="brief-rank">{i + 1}</span>
              <span className="brief-row-copy">
                <b>{n.title}</b>
                <small>{n.summary}</small>
                <span className="brief-row-meta">
                  {n.sources.map((s) => (
                    <span className="xy-brand-source" key={s.url}>
                      <AppBadge appId={s.name} compact />{s.name}
                    </span>
                  ))}
                </span>
              </span>
            </button>
          ))}
          {g.items.length > 3 && (
            <button
              className="brief-show-more"
              onClick={() =>
                setExpanded((v) =>
                  v.includes(g.id) ? v.filter((k) => k !== g.id) : [...v, g.id],
                )
              }
            >
              {expanded.includes(g.id) ? c.lessNews : c.moreNews} ⌄
            </button>
          )}
        </section>
      ))}
    </>
  );
}
export function DetailLayer() {
  const route = useXNavigation((s) => s.stack.at(-1)),
    { state } = useBridge(),
    c = useXStrings(),
    f = useFormat(),
    prefs = useXPreferences(),
    navigate = useSourceNavigation(),
    reading = useReadingPosition(`${state?.runId}:xy-detail:${route}`, !!route);
  useEffect(
    () =>
      BackDispatcher.register(
        "xiaoyi.detail",
        () => {
          if (!useXNavigation.getState().stack.length) return false;
          backX();
          return true;
        },
        960,
      ),
    [],
  );
  if (!route || !state) return null;
  const d = domains(state, "all"),
    m = executionModel(state),
    trip = travelView(state),
    briefs = m.briefs.filter((b) =>
      route.startsWith('briefing:') ? briefingRoute(b.key)===route
        : route.startsWith('notification:') ? notificationInsights(state,route.slice('notification:'.length),true).some(item=>item.key===b.key)
        : route === "activity" ? b.stale : route === "work"
        ? b.domain === "work"
        : route === "life"
          ? ["life", "travel"].includes(b.domain)
          : b.domain === route,
    );
  const title =
    route === "following"
      ? c.newsTitle
      : route === "activity"
        ? c.activityTitle
        : route === "settings"
          ? c.customize
          : route === "finance"
            ? c.finance
            : route === "agenda"
              ? c.agenda
              : route === "work"
                ? c.work
                : route === "life"
                  ? c.life
                  : c.detail;
  const obs = presentationFacts(state).observations.all.find((o) => "observation:" + o.id === route),
    story = d.news?.data.lists
      .flatMap((g) => g.items)
      .find((n) => "story:" + n.id === route),
    note = state.notifications.find((n) => "notification:" + n.id === route),
    proposal = state.proposals.find((p) => "proposal:" + p.id === route),
    workProposal = route === "work" ? overviewWorkProposal(state) : undefined,
    feishu = feishuChats(state).find((t) => t.id === note?.chatId);
  const travelStatus = (value: string) =>
    value === "cancelled" ? c.cancelled : (c.statuses as Record<string, string>)[value] ?? c.unverified;
  const travelAmount = (value: number) =>
    prefs.hidden
      ? "••••"
      : new Intl.NumberFormat(f.locale, {
          style: "currency",
          currency: "CNY",
          maximumFractionDigits: 0,
        }).format(value);
  const hasActivity =
    !!briefs.length ||
    !!d.build ||
    !!m.pending.length ||
    !!m.active.length ||
    !!m.followups.length ||
    !!m.receipts.length ||
    !!m.reports.length;
  return (
    <div
      className="xy-detail overlay"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <section className="sheet">
        <div className="sheet-top">
          <Close onClick={backX} />
          <span>
            {route === "following"
              ? c.newsTagline
              : route === "settings"
                ? c.settingsHint
                : c.agent}
          </span>
        </div>
        <h2>{story?.title ?? obs?.title ?? title}</h2>
        <div
          ref={reading}
          className="sheet-body"
          data-scroll-container="xiaoyi.detail"
          data-scroll-direction="vertical"
        >
          {route === "settings" ? (
            <>
              <Panel>
                <h3>{c.density}</h3>
                <div className="choice-row">
                  {[false, true].map((v) => (
                    <button
                      key={String(v)}
                      aria-pressed={prefs.compact === v}
                      onClick={() => useXPreferences.setState({ compact: v })}
                    >
                      <b>{v ? c.compact : c.full}</b>
                    </button>
                  ))}
                </div>
                {(["hidden", "largeText", "reduceTransparency"] as const).map(
                  (k) => (
                    <label className="setting-row" key={k}>
                      {k === "hidden" ? c.hideMoney : c[k]}
                      <input
                        className="switch"
                        type="checkbox"
                        checked={prefs[k]}
                        onChange={(e) =>
                          useXPreferences.setState({ [k]: e.target.checked })
                        }
                      />
                    </label>
                  ),
                )}
              </Panel>
              <Panel>
                <h3>{c.modules}</h3>
                {moduleKeys.map((k) => (
                  <label className="setting-row" key={k}>
                    {c[k]}
                    <input
                      className="switch"
                      type="checkbox"
                      checked={prefs.modules[k]}
                      onChange={(e) =>
                        useXPreferences.setState({
                          modules: { ...prefs.modules, [k]: e.target.checked },
                        })
                      }
                    />
                  </label>
                ))}
              </Panel>
            </>
          ) : null}
          {(route === "following" && !d.news?.data.lists.some(list => list.items.length > 0) || route === "finance" && !d.portfolio ||
            route === "work" && !d.build && !workProposal && !briefs.length ||
            route === "life" && !d.delivery && !briefs.length && !trip?.flights.length && !trip?.hotels.length && !trip?.changes.length && !trip?.refunds.length) && (
            <Panel>
              <h3>{c.domainEmpty[route as EmptyDomain].title}</h3>
              <p>{c.domainEmpty[route as EmptyDomain].detail}</p>
              <button className="story-link" onClick={() => pushX("settings")}>{c.customize}<ChevronRight size={13} /></button>
            </Panel>
          )}
          {route === "following" && d.news && d.news.data.lists.some(list => list.items.length > 0) && (
            <>
              <RecordAge record={d.news} />
              <NewsList key={d.news.id} data={d.news.data} />
            </>
          )}
          {story && (
            <Panel>
              {d.news && <RecordAge record={d.news} />}
              <h3>{c.facts}</h3>
              <p>{story.summary}</p>
              <h3>{c.analysis}</h3>
              <p>{story.impact}</p>
              {story.sources.map((s) => (
                <div className="story-link" key={s.url}>
                  <span className="xy-brand-source"><AppBadge appId={s.name} compact />{s.name}</span>
                  <small>{c.notLive}</small>
                </div>
              ))}
            </Panel>
          )}
          {route === "finance" && d.portfolio && (
            <>
              <RecordAge record={d.portfolio} />
              <PortfolioDetails data={d.portfolio.data} historical={d.portfolio.stale} />
            </>
          )}
          {workProposal && (
            <Panel>
              <h3>{c.prepared}</h3>
              <ApprovalRow id={workProposal.id} />
            </Panel>
          )}
          {briefs.map((b) => (
            <Panel key={b.key}>
              <div className="detail-eyebrow">
                <span>{b.title}</span>
                {b.stale && <span>{c.historical}</span>}
              </div>
              <h3>{b.conclusion}</h3>
              <p>{b.basis}</p>
              <div className="hub-evidence">
                <span>{b.stale ? c.historicalNext : c.next}</span>
                {b.next}
              </div>
              <details className="quiet-details">
                <summary>{c.sources}</summary>
                {b.sources.map((s) => (
                  <button
                    className="story-link"
                    key={s.kind + s.id}
                    onClick={() => {
                      if (s.kind === "observation")
                        pushX("observation:" + s.id);
                      else if (s.kind === "proposal") pushX("proposal:" + s.id);
                      else if (s.kind === "notification")
                        pushX("notification:" + s.id);
                      else if (s.kind === "calendar") pushX("agenda");
                      else navigate("email", "/message/" + s.id);
                    }}
                  >
                    {s.kind === "observation"
                      ? state.observations?.find((o) => o.id === s.id)?.title
                      : s.kind === "proposal"
                        ? state.proposals.find((p) => p.id === s.id)?.summary
                        : s.kind === "notification"
                          ? state.notifications.find((n) => n.id === s.id)
                              ?.title
                          : s.kind === "calendar"
                            ? state.calendarEvents?.find((e) => e.id === s.id)
                                ?.title
                            : state.emails.find((e) => e.id === s.id)?.subject}
                    <ChevronRight size={13} />
                  </button>
                ))}
              </details>
            </Panel>
          ))}
          {(route === "work" || route === "activity") && d.build && (
            <Panel>
              <RecordAge record={d.build} />
              <h3>{d.build.data.project}</h3>
              <p>{d.build.data.status}</p>
              <p>
                {d.build.data.passed}/{d.build.data.total} ·{" "}
                {d.build.data.environment}
              </p>
              <div className="hub-evidence">
                <span>
                  {c.responsible} · {d.build.data.owner}
                </span>
                {c.artifact} · {d.build.data.artifact}
                <p>{d.build.data.next}</p>
              </div>
            </Panel>
          )}
          {route === "life" && d.delivery && (
            <Panel>
              <RecordAge record={d.delivery} />
              <h3>{d.delivery.data.title}</h3>
              <p>
                {f.time(TimeService.parseToTimestamp(d.delivery.data.eta))} ·{" "}
                {d.delivery.data.status}
              </p>
              <p>{d.delivery.data.detail}</p>
              <div className="hub-evidence">{d.delivery.data.next}</div>
            </Panel>
          )}
          {route === "life" && trip && (trip.flights.length > 0 || trip.hotels.length > 0 || trip.changes.length > 0 || trip.refunds.length > 0) && (
            <Panel>
              <div className="detail-eyebrow">
                <span>{c.travel}</span>
              </div>
              {trip.changes.map((change) => (
                <p key={change.id}>
                  {c.reissuePending} · {change.orderId}
                </p>
              ))}
              {trip.flights.map((order) => (
                <section className="glass-panel refractive" key={order.id}>
                  <div className="detail-eyebrow">
                    <span>
                      <Plane size={14} /> {c.ticket}
                    </span>
                    <span>{travelStatus(order.status)}</span>
                  </div>
                  {order.segments?.map((segment, index) => (
                    <div className="calendar-item" key={index}>
                      <time>
                        {segment.direction === "outbound" ? c.depart : c.return}
                      </time>
                      <span>
                        <b>
                          {segment.from} → {segment.to}
                        </b>
                        <small>
                          {f.date(
                            TimeService.parseToTimestamp(segment.departureAt),
                          )} · {f.time(
                            TimeService.parseToTimestamp(segment.departureAt),
                          )} → {f.time(
                            TimeService.parseToTimestamp(segment.arrivalAt),
                          )} · {travelStatus(segment.status)}
                        </small>
                      </span>
                    </div>
                  ))}
                  <small>{order.id}</small>
                </section>
              ))}
              {trip.hotels.map((hotel) => (
                <section className="glass-panel refractive" key={hotel.id}>
                  <div className="detail-eyebrow">
                    <span>
                      <Building2 size={14} /> {c.hotel}
                    </span>
                    <span>{travelStatus(hotel.status)}</span>
                  </div>
                  <h3>{hotel.hotelName}</h3>
                  <p>
                    {hotel.checkIn?.slice(5).replace("-", "/")}—
                    {hotel.checkOut?.slice(5).replace("-", "/")} ·{" "}
                    {hotel.roomType === "twin"
                      ? c.twin
                      : hotel.roomType === "double"
                        ? c.double
                        : hotel.roomType} · {hotel.guests} {c.people}
                  </p>
                  <div className="hub-evidence">
                    {hotel.id} · {travelAmount(hotel.amount)}
                  </div>
                </section>
              ))}
              {!!trip.refunds.length && (
                <section className="glass-panel refractive">
                  <div className="detail-eyebrow">
                    <span>
                      <ReceiptText size={14} /> {c.refund}
                    </span>
                  </div>
                  {trip.refunds.map((refund) => (
                    <div className="setting-row" key={refund.id}>
                      <span>
                        <b>
                          {refund.received ? c.received : c.refundPending}
                        </b>
                        <small>
                          {refund.orderId} · {c.platform}
                          {travelStatus(refund.platformStatus)}
                        </small>
                      </span>
                      <strong>{travelAmount(refund.amount)}</strong>
                    </div>
                  ))}
                </section>
              )}
            </Panel>
          )}
          {route === "agenda" && (
            <Panel>
              {!m.calendar.length && <><h3>{c.domainEmpty.agenda.title}</h3><p>{c.domainEmpty.agenda.detail}</p></>}
              {m.calendar.map((e) => (
                <div className="calendar-item" key={e.id}>
                  <time>{f.time(e.startTs)}</time>
                  <span>
                    <b>{e.title}</b>
                    <small>
                      {f.time(e.endTs)} · {e.location ?? ""}
                    </small>
                    {e.description && <small>{e.description}</small>}
                  </span>
                </div>
              ))}
              <button
                className="story-link"
                onClick={() => navigate("calendar")}
              >
                {c.openCalendar} ↗
              </button>
            </Panel>
          )}
          {route === "activity" && (
            <>
              {!!m.pending.length && <Panel>
                <h3>{c.prepared} · {m.pending.length}</h3>
                {m.pending.map((p) => (
                  <button
                    className="task-tile"
                    key={p.id}
                    onClick={() => pushX("proposal:" + p.id)}
                  >
                    <Sparkles size={17} />
                    <span>
                      <b>{p.summary}</b>
                      <small>{p.recommendation}</small>
                    </span>
                    <ChevronRight size={13} />
                  </button>
                ))}
              </Panel>}
              {!!m.active.length && (
                <Panel>
                  <h3>{c.running}</h3>
                  {m.active.map((t) => (
                    <p key={t.id}>{t.summary || c.thinking}</p>
                  ))}
                </Panel>
              )}
              {!!m.followups.length && (
                <Panel>
                  <h3>{c.waiting}</h3>
                  {m.followups.map((t) => (
                    <p key={t.id}>
                      {f.time(t.dueAt)} · {t.reason}
                    </p>
                  ))}
                </Panel>
              )}
              {!!m.receipts.length && (
                <Panel>
                  <h3>{c.verified}</h3>
                  {m.receipts.map((p) => (
                    <details className="quiet-details" key={p.id}>
                      <summary>{p.summary}</summary>
                      <ApprovalDetail id={p.id} />
                    </details>
                  ))}
                </Panel>
              )}
              {!!m.reports.length && <Panel>
                <details className="quiet-details">
                  <summary>{c.reports}</summary>
                  {m.reports.map((t) => (
                    <p key={t.id}>{t.finalResponse}</p>
                  ))}
                </details>
              </Panel>}
              {!hasActivity && (
                <Panel>
                  <h3>{c.domainEmpty.activity.title}</h3>
                  <p>{c.domainEmpty.activity.detail}</p>
                </Panel>
              )}
            </>
          )}
          {proposal && (
            <Panel>
              <ApprovalRow id={proposal.id} />
            </Panel>
          )}
          {note && (
            <Panel>
              <div className="detail-eyebrow">
                {note.appId} · {f.time(note.timestamp)}
              </div>
              <h3>{note.title}</h3>
              <p>{note.body}</p>
              {feishu && (
                <>
                  {feishu.messages.map((msg) => (
                    <div className="xy-source-message" key={msg.id}>
                      <small>
                        {msg.senderName} · {f.time(msg.timestamp)}
                      </small>
                      <p>{msg.content}</p>
                    </div>
                  ))}
                </>
              )}
              {note.observationId && (
                <button
                  className="story-link"
                  onClick={() => pushX("observation:" + note.observationId)}
                >
                  {c.viewEvidence} ›
                </button>
              )}
              {state.proposals
                .filter((p) => p.sourceNotificationId === note.id)
                .map((p) => (
                  <ApprovalRow key={p.id} id={p.id} />
                ))}
            </Panel>
          )}
          {obs && (
            <Panel>
              <div className="detail-eyebrow">
                {c.notLive} · {obs.appId}
              </div>
              <RecordAge record={obs} />
              {obs.kind === "news" ? (
                <NewsList data={obs.data} />
              ) : obs.kind === "portfolio" ? (
                <PortfolioDetails data={obs.data} historical={obs.stale} />
              ) : (
                Object.entries(obs.data).map(([key, v]) => (
                  <p key={key}>{String(v)}</p>
                ))
              )}
            </Panel>
          )}
        </div>
      </section>
    </div>
  );
}
function PortfolioDetails({ data, historical = false }: { data: PortfolioData; historical?: boolean }) {
  const c = useXStrings(),
    f = useFormat(),
    { hidden } = useXPreferences(),
    p = portfolioFacts(data),
    amount = (n: number) =>
      hidden
        ? "••••"
        : new Intl.NumberFormat(f.locale, {
            style: "currency",
            currency: data.currency,
            maximumFractionDigits: 0,
          }).format(n);
  return (
    <>
      <Panel>
        <div className="detail-eyebrow">
          <span>{c.amount}</span>
          <button
            className="asset-toggle"
            onClick={() => useXPreferences.setState({ hidden: !hidden })}
          >
            {hidden ? c.showMoney : c.hideMoney}
          </button>
        </div>
        <div className="finance-value">
          {amount(p.value)}
          <span>
            {(p.change * 100).toFixed(2)}% · {historical ? c.snapshotChange : c.today}
          </span>
        </div>
        <FinanceChart data={data} />
        <p>
          {data.chart[0]?.label}—{data.chart.at(-1)?.label} · {c.benchmark}{" "}
          {data.benchmarkName} · {c.normalized}
        </p>
      </Panel>
      <Panel>
        <h3>
          {historical ? c.snapshotChange : c.today} {amount(p.profit)}
        </h3>
        {p.contributors.map((v) => (
          <div className="setting-row" key={v.id}>
            <span>{v.name}</span>
            <b>{amount(v.profit)}</b>
          </div>
        ))}
        <div className="hub-evidence">
          {data.riskSector} {(p.exposure * 100).toFixed(1)}% · {c.risk}{" "}
          {(data.limit * 100).toFixed(0)}%
        </div>
      </Panel>
    </>
  );
}

type EmptyDomain = "following" | "work" | "finance" | "life" | "agenda";
/** Enabled domains remain present; absence and expired history never become invented facts. */
function DomainPlaceholder({ route, label, icon, className, historical = false }: {
  route: EmptyDomain; label: string; icon: React.ReactNode; className: string; historical?: boolean;
}) {
  const c = useXStrings(), compact = useXPreferences((prefs) => prefs.compact);
  return <article data-domain={route} data-content-state={historical ? "historical" : "empty"} className={`domain-card ${className} xy-domain-placeholder refractive`}>
    <button className="domain-main" onClick={() => pushX(route)}>
      <span className="domain-label">{icon}<b>{label}</b><ChevronRight size={12} /></span>
      <p className="hub-conclusion">{historical ? c.historyPending : c.domainEmpty[route].title}</p>
      {!compact && !historical && <small className="hub-context">{c.domainEmpty[route].hint}</small>}
    </button>
  </article>;
}

function RecordAge({ record }: { record: Observation }) {
  const c = useXStrings(), f = useFormat();
  const timestamp = TimeService.parseToTimestamp(record.observedAt);
  return <p className="detail-eyebrow">
    {record.stale ? c.historical : c.fresh} · {f.date(timestamp)} {f.time(timestamp)}
  </p>;
}
