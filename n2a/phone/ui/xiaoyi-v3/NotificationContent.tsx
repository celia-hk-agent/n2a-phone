import React from "react";
import type { OSNotification } from "../../../os/types";
import { useBridge } from "../../mobile/bridge";
import { AppBadge, useFormat } from "./shared";
import { appNames } from "./res/apps";
import { useXStrings } from "./res/strings";

/** Reading layout shared by notifications and Xiaoyi's source-backed suggestions. */
export function NotificationContent({ note, count = 1 }: {
  note: Pick<OSNotification, "appId" | "title" | "body" | "timestamp">;
  count?: number;
}) {
  const f = useFormat(), c = useXStrings();
  const now = useBridge((s) => s.state?.time);
  const elapsed = now === undefined ? -1 : now - note.timestamp;
  const relative = new Intl.RelativeTimeFormat(f.locale, { numeric: "always" });
  const time = elapsed < 0 ? f.time(note.timestamp)
    : elapsed < 60_000 ? c.notificationNow
    : elapsed < 3_600_000 ? relative.format(-Math.floor(elapsed / 60_000), "minute")
    : elapsed < 86_400_000 ? relative.format(-Math.floor(elapsed / 3_600_000), "hour")
    : f.date(note.timestamp);
  const app = appNames[note.appId ?? "assistant"] ?? note.appId;
  return <>
    <span className="notification-icon">
      <AppBadge appId={note.appId} />
      {count > 1 && <span className="notification-count" aria-hidden="true">{count > 99 ? "99+" : count}</span>}
    </span>
    <span className="notification-cover-copy">
      <span className="sr-only">{app}{count > 1 ? ` · ${count} ${c.notifications}` : ""} · </span>
      <span className="notification-meta">
        <b className="notification-title" title={note.title}>{note.title || app}</b>
        <time title={`${f.date(note.timestamp)} ${f.time(note.timestamp)}`}>{time}</time>
      </span>
      {note.body && <span className="notification-body">{note.body}</span>}
    </span>
  </>;
}
