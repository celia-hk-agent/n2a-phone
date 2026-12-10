import React, { useId } from "react";
import { ChevronUp, Sparkles } from "lucide-react";
import { useBridge, call } from "../../mobile/bridge";
import {
  proposalActions,
  actionFailure,
} from "../../mobile/actionPresentation";
import { presentCeliaAction } from "../celia-v1/actionPreview";
import {
  useUIDrafts,
  useUISelection,
  draftKey,
  setUIDraft,
  clearUIDraft,
  selectUIOption,
} from "../state";
import { useReadingExpansion } from "../celia-v2/continuity";
import { useXStrings } from "./res/strings";
import { AppBadge, useFormat } from "./shared";
import { decisionPreview, decisionActionPreview, requestMatchesSource } from './decisionPresentation';
import { pushX } from './navigation';
import {realPhoneStrings} from '../../../shared/res/phoneStrings';
import {nowPresentation} from './nowPresentation';

export function useApproval(id: string) {
  const c = useXStrings(), f = useFormat();
  const { state, decidable, pending, deciding } = useBridge(),
    drafts = useUIDrafts((s) => s.drafts),
    selection = useUISelection((s) => s.selections);
  const p = state?.proposals.find((p) => p.id === id),
    key = p ? draftKey(p.id, p.version) : "",
    edits = drafts[key],
    option = selection[key] ?? p?.selectedOptionId;
  const actions = p ? proposalActions(p, option) : [],
    busy = pending || deciding?.id === id,
    canEdit = state?.uiCapabilities?.messageBodyEdits === 1;
  const enabled = !!p && p.status === "pending" && decidable && !busy;
  const allow =
    enabled &&
    !p!.needsReview &&
    actions.length > 0 &&
    (!p!.options?.length || p!.options.some(o => o.id === option)) &&
    (!edits || (canEdit && Object.values(edits).every((v) => v.trim())));
  async function decide(decision: string) {
    if (!p) return;
    await call("agent.proposals.decide", {
      id: p.id,
      expectedVersion: p.version,
      decision,
      ...(decision === "approve" && option ? { optionId: option } : {}),
      ...(decision === "approve" && edits ? { messageEdits: edits } : {}),
    });
    clearUIDraft(key);
  }
  return {
    preview: p && state ? decisionPreview(p, state, c, f, edits, option) : undefined,
    p,
    state,
    key,
    edits,
    option,
    actions,
    busy,
    canEdit,
    enabled,
    allow,
    decide,
    oldKeys: Object.keys(drafts).filter(
      (k) => k.startsWith(id + ":") && k !== key,
    ),
    drafts,
  };
}
export function QuickAllow({
  id,
  onComplex,
  targetVisible = false,
}: {
  id: string;
  onComplex?: () => void;
  targetVisible?: boolean;
}) {
  const a = useApproval(id),
    c = useXStrings();
  if (!a.p || !a.preview || a.p.status !== "pending" || (!a.actions.length && !a.p.options?.length)) return null;
  const complex = !a.preview.quick || !targetVisible;
  return (
    <button
      className="quick-allow"
      data-keep-keyboard="true"
      disabled={complex ? a.busy : !a.allow}
      aria-label={(complex ? c.decisionView : c.allow) + " · " + a.preview.title + " · " + a.preview.request}
      onClick={(e) => {
        e.stopPropagation();
        if (complex) (onComplex ?? (() => pushX('proposal:'+id)))();
        else void a.decide("approve").catch(() => {});
      }}
    >
      <span>{a.busy ? c.working : complex ? c.decisionView : c.allow}</span>
    </button>
  );
}
export function ApprovalDetail({
  id,
  showTitle = false,
  onCollapse,
}: {
  id: string;
  showTitle?: boolean;
  onCollapse?: () => void;
}) {
  const a = useApproval(id),
    c = useXStrings(),
    f = useFormat(),
    field = useId();
  if (!a.p || !a.state) return null;
  const p = a.p;
  // Reuse an existing heading as the disclosure; no separate footer or input.
  const heading = (text: React.ReactNode, htmlFor?: string, collapsible = false) =>
    onCollapse && collapsible ? (
      <button type="button" className="prepared-label xy-approval-toggle" aria-expanded="true" aria-label={c.collapse + " · " + a.preview?.title} onClick={onCollapse}>
        <span>{text}</span><ChevronUp size={12} aria-hidden="true" />
      </button>
    ) : <label className="prepared-label" htmlFor={htmlFor}>{text}</label>;
  return (
    <div
      className="xy-approval-detail agent-approval-card"
      data-approval-id={id}
      data-approval-status={p.status}
      data-keep-keyboard="true"
      aria-busy={a.busy}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {showTitle && <h3>{a.preview?.title}</h3>}
      {p.status==='pending'&&a.state.callTransport==='twilio-human'&&a.actions.some(action=>{const digits=String(action.params.number??'').replace(/\D/g,'').replace(/^852(?=\d{8}$)/,'');return action.method==='contacts.calls.dial'&&!/^(\d)\1{7}$/.test(digits);})&&<p className="inline-warning" role="alert">{realPhoneStrings.liveApproval}</p>}
      {!p.options?.length && !a.actions.length && onCollapse && heading(a.preview?.title, undefined, true)}
      {p.needsReview && <p className="inline-warning">{c.allowReview}</p>}
      {!!p.options?.length && (
        <fieldset className="xy-options">
          <legend>{onCollapse ? heading(c.planNeedsChoice, undefined, true) : c.planNeedsChoice}</legend>
          {p.options.map((o) => (
            <label key={o.id}>
              <input
                type="radio"
                name={field}
                checked={a.option === o.id}
                disabled={!a.enabled || !!a.edits}
                onChange={() => selectUIOption(a.key, o.id)}
              />
              <span>{o.label}</span>
            </label>
          ))}
        </fieldset>
      )}
      {(!p.options?.length || a.option) &&
        a.actions.map((action, i) => {
          const item = decisionActionPreview(action, a.state!, c, f),
            message = item.message,
            calendar = action.method.startsWith("calendar.events."),
            preview = message
              ? {label:item.title, body:action.method==='email.messages.reply'?String(action.params.body??''):String(action.params.content??''), subject:action.method==='email.messages.reply'?a.state!.emails.find(e=>e.id===action.params.id)?.subject:undefined}
              : presentCeliaAction(action, a.state!, c);
          return (
            <div className="prepared-result briefing-draft" key={i}>
              {heading(message
                  ? preview.label
                  : calendar
                    ? c.calendarChange
                    : preview.label, field + i, i === 0 && !p.options?.length)}
              {preview.subject && <small>{preview.subject}</small>}
              {message && p.status === "pending" ? (
                <textarea
                  id={field + i}
                  className="direct-draft"
                  data-keep-keyboard="true"
                  aria-label={c.draft + " · " + preview.label}
                  value={a.edits?.[i] ?? preview.body}
                  rows={Math.min(
                    5,
                    Math.max(
                      1,
                      Math.ceil((a.edits?.[i] ?? preview.body).length / 26),
                    ),
                  )}
                  maxLength={10000}
                  readOnly={!a.enabled || p.needsReview || !a.canEdit}
                  onChange={(e) => setUIDraft(a.key, i, e.target.value)}
                />
              ) : (
                <p className="xy-action-body">
                  {calendar && item.body !== c.decisionReview ? item.body : preview.body}
                </p>
              )}
            </div>
          );
        })}
      {p.status === "pending" && (
        <>
          <div className="brief-row-actions">
            <button
              className="btn inline-primary"
              disabled={!a.allow}
              onClick={() => void a.decide("approve").catch(() => {})}
            >
              {a.busy ? c.working : c.allow}
            </button>
            <button
              className="btn inline-text"
              disabled={!a.enabled}
              onClick={() => void a.decide("reject").catch(() => {})}
            >
              {c.cancel}
            </button>
          </div>
        </>
      )}
      {a.edits && (
        <button
          className="text-button"
          disabled={a.busy}
          onClick={() => clearUIDraft(a.key)}
        >
          {c.draftEdited} · {c.discard}
        </button>
      )}
      {a.oldKeys.map((k) => (
        <details key={k} className="xy-change">
          <summary>{c.recovery}</summary>
          {Object.values(a.drafts[k]).map((v, i) => (
            <p key={i}>{v}</p>
          ))}
          <button className="text-button" onClick={() => clearUIDraft(k)}>
            {c.discard}
          </button>
        </details>
      ))}
      {p.status === "failed" && (
        <p className="inline-warning" role="alert">
          {actionFailure(
            p.actionResults.find((r) => r.status === "failed")?.error,
          )}
        </p>
      )}
      {p.status !== "pending" && (
        <p className="xy-receipt">
          {c.statuses[p.status as keyof typeof c.statuses] ?? p.status} ·{" "}
          {p.actionResults.filter((r) => r.status === "succeeded").length}/
          {p.actionResults.length}
        </p>
      )}
    </div>
  );
}
export function ApprovalLine({
  id,
  mode = "notification",
  expanded,
  onExpandedChange,
}: {
  id: string;
  mode?: "notification" | "now" | "chat";
  expanded?: boolean;
  onExpandedChange?: (open: boolean) => void;
}) {
  const a = useApproval(id),
    c = useXStrings();
  const [rememberedOpen, rememberOpen] = useReadingExpansion(
    `${a.state?.runId}:proposal:${id}:${mode}`,
  );
  const open = expanded ?? rememberedOpen;
  const setOpen = onExpandedChange ?? rememberOpen;
  if (!a.p || !a.state) return null;
  const targetVisible = requestMatchesSource(a.p,a.state);
  const text = a.preview?.message && !targetVisible ? c.requestCheckTarget : a.preview?.request ?? c.requestPlan;
  return (
    <div
      className={
        "notification-agent " +
        (open ? "advice-expanded" : "advice-collapsed") +
        " xy-approval-" +
        mode
      }
      data-approval-id={id}
    >
      {!open && <div className="advice-line">
        <button
          className="advice-peek"
          aria-expanded={open}
          aria-label={c.expand + " · " + a.preview?.title + " · " + text}
          onClick={() => setOpen(!open)}
        >
          {mode !== "now" && (
            <span className="advice-mark" aria-hidden="true">
              <Sparkles size={12} />
            </span>
          )}
          <span className="xy-action-request" title={text}>{text}</span>
        </button>
        <QuickAllow id={id} targetVisible={targetVisible} onComplex={() => setOpen(true)} />
      </div>}
      {open && (
        <ApprovalDetail id={id} onCollapse={() => setOpen(false)} />
      )}
    </div>
  );
}
export function ApprovalRow({ id }: { id: string }) {
  const { p, state, preview } = useApproval(id);
  if (!p || !state) return null;
  const n = state.notifications.find((n) => n.id === p.sourceNotificationId);
  return (
    <article className="brief-list-row actionable">
      <div className="brief-row-main">
        <AppBadge appId={n?.appId} />
        <div className="brief-row-content">
          <div className="brief-row-title">
            <b>{preview?.title}</b>
          </div>
          <ApprovalDetail id={id} />
        </div>
      </div>
    </article>
  );
}

/** Compact feedback names the actual target and the version-bound action request. */
export function DecisionRow({id,onOpen}:{id:string;onOpen:()=>void}) {
  const {p,preview}=useApproval(id);
  if(!p||!preview)return null;
  return <div className="brief-peek-row xy-decision-row" data-decision-id={id}>
    <button className="brief-peek-open xy-decision-copy" onClick={onOpen}>
      <span className="xy-decision-title" aria-label={preview.title}>
        {preview.appId && <AppBadge appId={preview.appId} compact/>}
        <span>{preview.displayTitle ?? preview.title}</span>
      </span>
      <span className="xy-decision-body xy-action-request">{preview.request}</span>
    </button>
    <QuickAllow id={id} targetVisible onComplex={onOpen}/>
  </div>;
}

/** Now is a batch overview; individual decisions live in its expanded rows. */
export function NowRow({id,onOpen}:{id:string;onOpen:()=>void}) {
  const {p,state,preview,option}=useApproval(id),c=useXStrings();
  if(!p||!state||!preview)return null;
  const matter=nowPresentation(p,state,preview,c,option);
  return <div className="brief-peek-row xy-decision-row xy-now-row" data-now-id={id}>
    <button className="brief-peek-open xy-decision-copy" onClick={onOpen}>
      <span className="xy-decision-title">{matter.appId&&<AppBadge appId={matter.appId} compact/>}<span>{matter.title}</span></span>
      <span className="xy-decision-body xy-action-request">{matter.body}</span>
    </button>
  </div>;
}
