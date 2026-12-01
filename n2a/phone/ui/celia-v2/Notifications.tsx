import React, { useEffect } from "react";
import { ChevronRight, LockKeyhole, LayoutGrid } from "lucide-react";
import { useBridge } from "../../mobile/bridge";
import { openActionBoard } from "../../mobile/boardState";
import { BackDispatcher } from "../../../os/BackDispatcher";
import { SystemShadeService } from "../../../os/SystemShadeService";
import { LockScreenService } from "../../../os/LockScreenService";
import { useKeyboard } from "../../../os/keyboard/useKeyboard";
import { getAppManifest } from "../../../os/data/appRegistry";
import { AppIcon } from "../../../os/components/AppIcon";
import type { OSNotification } from "../../../os/types";
import { notificationModel } from "./model";
import { CeliaApprovalV2 } from "./Approval";
import { Composer, Status, useFormat, useSourceNavigation } from "./shared";
import { useV2Strings } from "./res/strings";
import { useReadingExpansion, useReadingPosition } from "./continuity";

function Source({ note }: { note: OSNotification }) {
  const c = useV2Strings(),
    f = useFormat(),
    open = useSourceNavigation(),
    manifest = note.appId ? getAppManifest(note.appId) : undefined;
  return (
    <button
      className="v2-source"
      disabled={!note.appId}
      onClick={() => note.appId && open(note.appId, note.route)}
      aria-label={c.source + " · " + note.title}
    >
      <header>
        {manifest && (
          <AppIcon
            manifest={manifest}
            size={23}
            radius={7}
            showShadow={false}
          />
        )}
        <strong>{note.title}</strong>
        <time>{f.time(note.timestamp)}</time>
      </header>
      <p>{note.body}</p>
    </button>
  );
}
export function CeliaNotifications({ locked = false }: { locked?: boolean }) {
  const c = useV2Strings(),
    f = useFormat(),
    { state, approvingId } = useBridge(),
    { height } = useKeyboard();
  const [expanded, setExpanded] = useReadingExpansion(
    `${state?.runId}:notifications`,
  );
  const reading = useReadingPosition(`${state?.runId}:notifications`, !!state);
  useEffect(
    () =>
      BackDispatcher.register(
        "celia.v2.notifications",
        () => {
          if (locked) return false;
          if (expanded) {
            setExpanded(false);
            return true;
          }
          SystemShadeService.close();
          return true;
        },
        810,
      ),
    [locked, expanded],
  );
  if (!state) return null;
  const { attention, groups } = notificationModel(state, approvingId);
  function group(row: (typeof attention)[number]) {
    return (
      <div className="v2-notification" key={row.notification.id}>
        {!row.notification.approvalId && <Source note={row.notification} />}
        {row.notification.approvalId && (
          <CeliaApprovalV2 approvalId={row.notification.approvalId} />
        )}
        {row.approvals.map((p) => (
          <CeliaApprovalV2 key={p.id} approvalId={p.approvalId!} attached />
        ))}
      </div>
    );
  }
  return (
    <section
      className={"v2-surface v2-notifications" + (locked ? " is-locked" : "")}
      style={{ bottom: height }}
      data-status-bar-foreground="light"
      data-navigation-bar-foreground="light"
    >
      <Status time={state.time} />
      <div
        ref={reading}
        className="v2-notification-scroll"
        data-shade-scroll="true"
        data-scroll-container="celia.notifications"
        data-scroll-direction="vertical"
      >
        <header className="v2-lock-heading">
          <div>
            <p>{f.date(state.time)}</p>
            <time>{f.time(state.time)}</time>
          </div>
          <button
            className="v2-icon"
            aria-label={c.overview}
            onClick={() => {
              SystemShadeService.close();
              openActionBoard();
            }}
          >
            {locked ? <LockKeyhole size={18} /> : <LayoutGrid size={18} />}
          </button>
        </header>
        {!!attention.length && (
          <div className="v2-now v2-glass">
            <button
              className="v2-now-summary"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              <div>
                <span className="v2-eyebrow">
                  {c.now} ·{" "}
                  {attention.reduce(
                    (n, g) =>
                      n +
                      g.approvals.length +
                      (g.notification.approvalId ? 1 : 0),
                    0,
                  )}{" "}
                  {c.attention}
                </span>
                <strong>
                  {attention
                    .map(
                      (g) =>
                        state.proposals.find(
                          (p) =>
                            p.id ===
                            (g.notification.approvalId ??
                              g.approvals[0]?.approvalId),
                        )?.summary,
                    )
                    .filter(Boolean)
                    .slice(0, 2)
                    .join(" · ")}
                </strong>
              </div>
              <ChevronRight
                size={17}
                style={{ transform: expanded ? "rotate(90deg)" : undefined }}
              />
            </button>
            {expanded && (
              <div className="v2-now-rows">{attention.map(group)}</div>
            )}
          </div>
        )}
        {groups.map(({ appId, items }) => (
          <section className="v2-app-stack v2-glass" key={appId}>
            {group(items[0])}
            {items.length > 1 && (
              <details>
                <summary>
                  {c.more} · {items.length - 1}
                  <ChevronRight size={13} />
                </summary>
                {items.slice(1).map(group)}
              </details>
            )}
          </section>
        ))}
        {!groups.length && !attention.length && (
          <p className="v2-empty">{c.noNotifications}</p>
        )}
      </div>
      <Composer />
      {locked && (
        <button
          className="v2-home"
          aria-label={c.back}
          onClick={LockScreenService.unlock}
        />
      )}
    </section>
  );
}
