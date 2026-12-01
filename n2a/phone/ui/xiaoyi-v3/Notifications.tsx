import {briefingRoute,briefingApp,notificationInsights,nowInsights} from './notificationInsights';
import { domains } from "./model";
import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Sparkles } from "lucide-react";
import { useBridge, call } from "../../mobile/bridge";
import { groupNotifications } from "../../../os/utils/groupNotifications";
import { projectNotifications } from "../../mobile/notifications";
import { BackDispatcher } from "../../../os/BackDispatcher";
import { SystemShadeService } from "../../../os/SystemShadeService";
import {
  useReadingExpansion,
  useReadingPosition,
} from "../celia-v2/continuity";
import { useUIDrafts, useUISelection, draftKey, clearUIDraft } from "../state";
import {
  Surface,
  AppBadge,
  Heading,
  useSourceNavigation,
  useFormat,
} from "./shared";
import { ApprovalLine, ApprovalRow, NowRow } from "./Approval";
import {decisionPreview} from './decisionPresentation';
import {approvalIntent, executeApprovalBatch} from './approvalBatch';
import { useXStrings } from "./res/strings";
import { useXNavigation, pushX } from "./navigation";
import type { OSNotification } from "../../../os/types";
import { DetailLayer } from "./Overview";

import {InlineComposer} from './InlineComposer';
import {patchInline} from '../../mobile/inlineCommandState';
import { NotificationContent } from "./NotificationContent";
export function NotificationSource({
  note,
  count = 1,
  expanded = false,
  onClick,
}: {
  note: OSNotification;
  count?: number;
  expanded?: boolean;
  onClick?: () => void;
}) {
  const navigate = useSourceNavigation();
  const state=useBridge(s=>s.state);
  function open() {
    const runId=useBridge.getState().state?.runId;
    if(runId)patchInline(runId,{focusId:note.id});
    if (onClick) {
      onClick();
      return;
    }
    if(state&&(notificationInsights(state,note.id,true).length||state.proposals.some(p=>p.sourceNotificationId===note.id&&p.status==='pending')))
      pushX("notification:"+note.id);
    else if (note.appId && ["wechat", "email", "feishu"].includes(note.appId))
      navigate(note.appId, note.route);
    else pushX("notification:" + note.id);
  }
  return (
    <button className="notification-cover" data-command-notification={note.id} onClick={open}
      aria-expanded={count > 1 ? expanded : undefined}>
      <NotificationContent note={note} count={count} />
    </button>
  );
}
export function XiaoyiNotifications({ locked = false }: { locked?: boolean }) {
  const route = useXNavigation((s) => s.stack.at(-1));
  const drafts = useUIDrafts((s) => s.drafts),
    selections = useUISelection((s) => s.selections);
  const c = useXStrings(),f=useFormat(),
    { state, approvingId, decidable, pending } = useBridge();
  const batchLock=useRef(false);
  const [batchBusy,setBatchBusy]=useState(false),[batchNote,setBatchNote]=useState('');
  useEffect(()=>{setBatchNote('');},[state?.runId]);
  const [expanded, setExpanded] = useReadingExpansion(`${state?.runId}:xy-now`),
    reading = useReadingPosition(`${state?.runId}:xy-lock`);
  useEffect(
    () =>
      BackDispatcher.register(
        "xiaoyi.notifications",
        () => {
          if (expanded) {
            setExpanded(false);
            return true;
          }
          if (locked) return false;
          SystemShadeService.close();
          return true;
        },
        810,
      ),
    [locked, expanded],
  );
  if (!state) return null;
  const rows = groupNotifications(
      projectNotifications(state, approvingId),
      state.proposals,
    ),
    pendingProposals = state.proposals
      .filter(
        (p) =>
          p.status === "pending" &&
          (p.actions.length > 0 || !!p.options?.some(o=>o.actions.length)) &&
          !p.notificationDismissed &&
          p.id !== approvingId,
      )
      .sort(
        (a, b) =>
          (state.notifications.find((n) => n.id === b.sourceNotificationId)
            ?.timestamp ?? 0) -
          (state.notifications.find((n) => n.id === a.sourceNotificationId)
            ?.timestamp ?? 0),
      );
  const insights=nowInsights(state,pendingProposals);
  const progress = domains(state).build;
  const byApp = new Map<string, typeof rows>();
  for (const r of rows) {
    if (r.notification.approvalId) continue;
    const app = r.notification.appId ?? "assistant";
    byApp.set(app, [...(byApp.get(app) ?? []), r]);
  }
  const stacks = [...byApp].sort(
    (a, b) => b[1][0].notification.timestamp - a[1][0].notification.timestamp,
  );
  const hasBrief = !!pendingProposals.length || !!insights.length || !!progress || !!batchNote;
  const quiet = !stacks.length && !hasBrief;
  const intents=pendingProposals.map(p=>approvalIntent(p,state,drafts,selections));
  const bulkAllowed=intents.length>0&&intents.every(Boolean);
  const compactAllowed=pendingProposals.length<=3&&bulkAllowed&&pendingProposals.every(p=>{
    const key=draftKey(p.id,p.version);
    return decisionPreview(p,state,c,f,drafts[key],selections[key]??p.selectedOptionId).quick;
  });
  async function allowAll(){
    if(batchLock.current||!decidable||pending||state!.readOnly)return;
    if(!expanded&&!compactAllowed){setExpanded(true);setBatchNote(c.nowReviewAll);return;}
    if(!bulkAllowed)return;
    const runId=state!.runId;
    batchLock.current=true;setBatchBusy(true);setBatchNote('');
    try{
      const result=await executeApprovalBatch(runId,intents.filter((i):i is NonNullable<typeof i>=>!!i),{
        current:()=>({...useBridge.getState(),drafts:useUIDrafts.getState().drafts,selections:useUISelection.getState().selections}),
        submit:params=>call('agent.proposals.decide',params),
        completed:item=>clearUIDraft(draftKey(item.id,item.version)),
      });
      if(useBridge.getState().state?.runId===runId&&result.reason!=='complete'){
        setBatchNote(c.nowBatchStopped.replace('{done}',String(result.completed)).replace('{total}',String(result.total)));
        setExpanded(true);
      }
    }finally{batchLock.current=false;setBatchBusy(false);}
  }
  return (
    <Surface kind="notifications">
      <div className="xy-content" inert={!!route}>
        <div
          ref={reading}
          className="xy-scroll"
          data-shade-scroll="true"
          data-scroll-container="xiaoyi.notifications"
          data-scroll-direction="vertical"
        >
          <section className={"home-page lock-page" + (quiet ? " is-quiet" : "")}>
            <Heading onSettings={() => pushX("settings")} />
            {hasBrief && (
              <section
                className={
                  "summary-stack brief-list " +
                  (!expanded ? "brief-folded" : "")
                }
              >
                <div className="summary-card refractive">
                  <div className="xy-now-header" data-keep-keyboard="true">
                    <button className={'brief-toggle '+(expanded?'expanded':'')} aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
                      <span className="brief-toggle-header"><span><Sparkles size={14}/><b>{c.now}</b></span><ChevronDown size={11}/></span>
                    </button>
                    {!!pendingProposals.length&&<button className="quick-allow xy-now-allow" disabled={!decidable||state.readOnly||pending||batchBusy||(expanded&&!bulkAllowed)} onClick={()=>void allowAll()} aria-label={c.allAllow+' · '+pendingProposals.length}>
                      <span>{batchBusy?c.working:insights.length?c.allowPending:c.allAllow}</span>
                    </button>}
                  </div>
                  {batchNote&&<p className="xy-now-batch-note" role="status">{batchNote}</p>}
                  {expanded ? (
                    <>
                      <div>
                        {pendingProposals.map((p) => (
                          <ApprovalRow key={p.id} id={p.id} />
                        ))}
                        {insights.map(brief=><InsightRow key={brief.key} brief={brief} />)}
                      </div>
                    </>
                  ) : (
                    <div className="brief-peek-lines">
                      {pendingProposals.slice(0, 3).map((p) => (
                        <NowRow key={p.id} id={p.id} onOpen={() => setExpanded(true)} />
                      ))}
                      {insights.slice(0,Math.max(0,3-pendingProposals.length)).map(brief=><InsightRow key={brief.key} brief={brief} />)}
                      {progress && (
                        <div className="brief-peek-row">
                          <button
                            className="brief-peek-open"
                            onClick={() => pushX("activity")}
                          >
                            {progress.data.status}
                          </button>
                        </div>
                      )}
                      {pendingProposals.length+insights.length > 3 && (
                        <button
                          className="brief-more"
                          onClick={() => setExpanded(true)}
                        >
                          {c.more} · {pendingProposals.length+insights.length - 3}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </section>
            )}
            <section className="raw-section">
              <header className="raw-header sr-only">
                <h2>{c.notifications}</h2>
              </header>
              {stacks.map(([app, items]) => (
                <NotificationStack key={app} items={items} />
              ))}
              {quiet && (
                <p className="quiet-peek">{c.noNotifications}</p>
              )}
            </section>
          </section>
        </div>
        <InlineComposer surface={locked?"lock_screen":"notification_center"} />
      </div>
      <DetailLayer />
    </Surface>
  );
}
function NotificationStack({
  items,
}: {
  items: { notification: OSNotification; approvals: OSNotification[] }[];
}) {
  const state = useBridge((s) => s.state),
    [open, setOpen] = useReadingExpansion(
      `${state?.runId}:xy-stack:${items[0].notification.appId}`,
    ),
    c = useXStrings();
  const head = items[0];
  return (
    <section
      className={
        "notification-group " +
        (items.length > 1 ? "stacked " : "") +
        (open ? "open" : "")
      }
    >
      <div className="notification-face refractive">
        <NotificationSource
          note={head.notification}
          count={items.length}
          expanded={open}
          onClick={items.length > 1 ? () => setOpen(!open) : undefined}
        />
        {!head.approvals.length&&<NotificationInsight id={head.notification.id} />}
        {head.approvals.map((p) => (
          <ApprovalLine key={p.id} id={p.approvalId!} />
        ))}
      </div>
      {open && (
        <div className="notification-group-items">
          {items.slice(1).map((row) => (
            <article
              className="notification-original refractive"
              key={row.notification.id}
            >
              <NotificationSource note={row.notification} />
              {!row.approvals.length&&<NotificationInsight id={row.notification.id} />}
              {row.approvals.map((p) => (
                <ApprovalLine key={p.id} id={p.approvalId!} />
              ))}
            </article>
          ))}
          <button className="text-button" onClick={() => setOpen(false)}>
            {c.collapse}
          </button>
        </div>
      )}
    </section>
  );
}

/** Informational results are inspectable and never carry an approval control. */
function NotificationInsight({id}:{id:string}) {
  const state=useBridge(s=>s.state),c=useXStrings();
  const briefs=state?notificationInsights(state,id):[];
  if(!briefs.length)return null;
  return <div className="notification-agent xy-source-insight">
    <button className="advice-peek" onClick={()=>pushX('notification:'+id)} aria-label={c.viewProcessing+' · '+briefs[0].title}>
      <Sparkles size={12} aria-hidden="true"/><span>{briefs[0].conclusion}</span><ChevronRight size={12} aria-hidden="true"/>
    </button>
  </div>;
}
function InsightRow({brief}:{brief:NonNullable<import('../../../shared/types').PhoneState['briefings']>[number]}) {
  const state=useBridge(s=>s.state);
  if(!state)return null;
  return <div className="brief-peek-row xy-decision-row xy-now-row xy-now-insight" data-now-briefing={brief.key}>
    <button className="brief-peek-open xy-decision-copy" onClick={()=>pushX(briefingRoute(brief.key))}>
      <span className="xy-decision-title"><AppBadge appId={briefingApp(state,brief)} compact/><span>{brief.title}</span></span>
      <span className="xy-decision-body">{brief.conclusion}</span>
    </button>
  </div>;
}
