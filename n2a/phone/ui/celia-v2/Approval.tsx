import React, { useId } from "react";
import { useBridge, call } from "../../mobile/bridge";
import {
  proposalActions,
  actionFailure,
} from "../../mobile/actionPresentation";
import { presentCeliaAction } from "../celia-v1/actionPreview";
import { AgentCommandInput } from "../../mobile/AgentCommandInput";
import {
  useUIDrafts,
  draftKey,
  setUIDraft,
  clearUIDraft,
  useUISelection,
  selectUIOption,
} from "../state";
import { useV2Strings } from "./res/strings";
import { useFormat } from "./shared";
import * as TimeService from "../../../os/TimeService";

export function CeliaApprovalV2({
  approvalId,
  attached = false,
}: {
  approvalId: string;
  attached?: boolean;
}) {
  const c = useV2Strings(),
    f = useFormat(),
    field = useId();
  const { state, decidable, pending, deciding } = useBridge();
  const drafts = useUIDrafts((s) => s.drafts),
    selections = useUISelection((s) => s.selections);
  const p = state?.proposals.find((p) => p.id === approvalId);
  if (!p || !state) return null;
  const key = draftKey(p.id, p.version),
    option = selections[key] || p.selectedOptionId,
    actions = proposalActions(p, option),
    edits = drafts[key];
  const busy = pending || deciding?.id === p.id,
    enabled = decidable && !busy && p.status === "pending",
    canEdit = state.uiCapabilities?.messageBodyEdits === 1;
  const oldKeys = Object.keys(drafts).filter(
    (k) => k.startsWith(p.id + ":") && k !== key,
  );
  const allow =
    enabled &&
    !p.needsReview &&
    (!p.options?.length || !!option) &&
    (!edits || (canEdit && Object.values(edits).every((v) => v.trim())));
  async function decide(decision: string) {
    try {
      await call("agent.proposals.decide", {
        id: p!.id,
        expectedVersion: p!.version,
        decision,
        ...(decision === "approve" && option ? { optionId: option } : {}),
        ...(decision === "approve" && edits ? { messageEdits: edits } : {}),
      });
      clearUIDraft(key);
    } catch {
      /* Bridge preserves draft and reports uncertainty. */
    }
  }
  return (
    <article
      className={
        "agent-approval-card v2-approval" + (attached ? " attached" : "")
      }
      data-approval-id={p.id}
      aria-busy={busy}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {!attached && <h3>{p.summary}</h3>}
      {p.needsReview && <p className="v2-warning">{c.risk}</p>}
      {!!p.options?.length && (
        <fieldset className="v2-options">
          <legend>{c.plan}</legend>
          {p.options.map((o) => (
            <label key={o.id}>
              <input
                type="radio"
                name={field}
                checked={option === o.id}
                disabled={!enabled || !!edits}
                onChange={() => selectUIOption(key, o.id)}
              />
              <span>{o.label}</span>
            </label>
          ))}
        </fieldset>
      )}
      {(!p.options?.length || option) &&
        actions.map((a, i) => {
          const preview = presentCeliaAction(a, state, c),
            message = ["wechat.messages.send", "email.messages.reply"].includes(
              a.method,
            );
          const calendar =
            a.method === "calendar.events.update" ||
            a.method === "calendar.events.create";
          const data = (a.params.patch ?? a.params) as Record<string, unknown>;
          return (
            <div className="v2-action" key={i}>
              <label htmlFor={field + i}>
                {message ? preview.label : calendar ? c.agenda : preview.label}
              </label>
              {preview.subject && <small>{preview.subject}</small>}
              {message && p.status === "pending" ? (
                <textarea
                  id={field + i}
                  aria-label={c.draft + " · " + preview.label}
                  data-keep-keyboard="true"
                  rows={Math.min(
                    5,
                    Math.max(2, Math.ceil(preview.body.length / 24)),
                  )}
                  value={edits?.[i] ?? preview.body}
                  maxLength={10000}
                  readOnly={!enabled || p.needsReview || !canEdit}
                  onChange={(e) => setUIDraft(key, i, e.target.value)}
                />
              ) : (
                <p>
                  {calendar && data.startAt
                    ? `${f.time(TimeService.parseToTimestamp(String(data.startAt)))}–${f.time(TimeService.parseToTimestamp(String(data.endAt)))} · ${state.calendarEvents?.find((e) => e.id === a.params.id)?.title ?? data.title ?? c.agenda}`
                    : preview.body}
                </p>
              )}
            </div>
          );
        })}
      <div className="v2-proposal-bottom">
        <p>{p.recommendation}</p>
        {p.status === "pending" && (
          <button
            className="v2-allow"
            disabled={!allow}
            onClick={() => void decide("approve")}
          >
            {busy ? c.working : c.allow}
          </button>
        )}
      </div>
      {p.status === "pending" && (
        <div className="v2-secondary">
          <details>
            <summary>{c.change}</summary>
            <AgentCommandInput
              context={{
                source: "notification",
                proposalId: p.id,
                expectedVersion: p.version,
                ...(option ? { optionId: option } : {}),
              }}
              placeholder={c.change}
            />
          </details>
          <button disabled={!enabled} onClick={() => void decide("reject")}>
            {c.cancel}
          </button>
        </div>
      )}
      {!canEdit && p.status === "pending" && <small>{c.legacyEdits}</small>}
      {edits && (
        <button
          className="v2-text-button"
          disabled={busy}
          onClick={() => clearUIDraft(key)}
        >
          {c.discard}
        </button>
      )}
      {oldKeys.map((k) => (
        <details className="v2-warning" key={k}>
          <summary>{c.recovery}</summary>
          {Object.values(drafts[k]).map((v, i) => (
            <p key={i}>{v}</p>
          ))}
          <button onClick={() => clearUIDraft(k)}>{c.discard}</button>
        </details>
      ))}
      {p.status === "failed" && (
        <p className="v2-warning" role="alert">
          {actionFailure(
            p.actionResults.find((a) => a.status === "failed")?.error,
          )}
        </p>
      )}
      {p.status !== "pending" && (
        <small>
          {(c.statuses as Record<string, string>)[p.status] ?? p.status} ·{" "}
          {p.actionResults.filter((a) => a.status === "succeeded").length}/
          {p.actionResults.length}
        </small>
      )}
    </article>
  );
}
