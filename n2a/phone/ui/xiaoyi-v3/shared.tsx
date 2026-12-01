import React, { useLayoutEffect } from "react";
import {
  Sparkles,
  Signal,
  Wifi,
  X,
  Settings2,
  ChevronRight,
} from "lucide-react";
import { useOsStateStore } from "../../../os/OsStateStore";
import { useKeyboard } from "../../../os/keyboard/useKeyboard";
import { useBridge } from "../../mobile/bridge";
import {InlineComposer} from "./InlineComposer";
import { openActionBoard, closeActionBoard, useActionBoard } from "../../mobile/boardState";
import { SystemShadeService } from "../../../os/SystemShadeService";
import { LockScreenService } from "../../../os/LockScreenService";
import { useXPreferences } from "./preferences";
import { useXStrings } from "./res/strings";
import { useXWallpaper } from './wallpaper';
export { useFormat } from "../celia-v2/shared";
import { useSourceNavigation as useBaseNavigation } from "../celia-v2/shared";
import { activateXSurface, clearXDetails } from "./navigation";
export function useSourceNavigation() {
  const navigate = useBaseNavigation();
  return (...args: Parameters<typeof navigate>) => {
    clearXDetails();
    navigate(...args);
  };
}
import { useFormat } from "../celia-v2/shared";
import { AppBadge } from "./AppBadge";
export function Status() {
  const state = useBridge((s) => s.state),
    f = useFormat(),
    c = useXStrings(),
    battery = useOsStateStore((s) => s.hardware.battery.percent),
    wifi = useOsStateStore((s) => s.settings.global.wifiEnabled);
  return (
    <div className="hardware">
      <span>{state ? f.time(state.time) : ""}</span>
      <span
        className="status-connectivity"
        aria-label={`${c.signal} ${battery}%`}
      >
        <Signal size={18} />
        {wifi && <Wifi size={17} />}
        <svg className="status-battery" viewBox="0 0 28 14">
          <rect x=".7" y="1" width="23" height="12" rx="3" opacity=".65" />
          <rect
            x="2.5"
            y="2.8"
            width={Math.max(0, (19 * battery) / 100)}
            height="8.4"
            rx="1.4"
            fill="currentColor"
            stroke="none"
          />
          <path d="M26 5v4" strokeWidth="2" opacity=".7" />
        </svg>
      </span>
    </div>
  );
}
/** Original 390 px content coordinates, uniformly scaled to the simulator's 360 px viewport. */
export function Surface({
  children,
  kind,
  active = true,
  resident = false,
}: {
  children: React.ReactNode;
  kind: string;
  active?: boolean;
  resident?: boolean;
}) {
  useLayoutEffect(() => { if(active) activateXSurface(kind); }, [kind,active]);
  const { height } = useKeyboard(),
    p = useXPreferences();
  const entry=useActionBoard(s=>s.entry),wallpaper=useXWallpaper(s=>s.image);
  return (
    <section
      className={"xy-surface xy-" + kind}
      data-resident-page={resident?kind:undefined}
      data-page-active={active}
      data-page-entry={resident?entry:undefined}
      inert={!active}
      aria-hidden={!active||undefined}
      style={{ bottom: height }}
      data-keyboard-open={height > 0 || undefined}
      data-status-bar-foreground={active?"light":undefined}
      data-navigation-bar-foreground={active?"light":undefined}
    >
      <div
        className={
          "luma-phone density-balanced" +
          (p.largeText ? " large-text" : "") +
          (p.reduceTransparency ? " reduce-transparency" : "")
        }
        style={{ height: ((800 - height) * 13) / 12, '--xy-launcher-wallpaper':wallpaper } as React.CSSProperties}
      >
        <Status />
        {children}
      </div>
    </section>
  );
}
export function Composer() { return <InlineComposer surface="overview" />; }
export function Close({ onClick }: { onClick: () => void }) {
  const c = useXStrings();
  return (
    <button className="close refractive" aria-label={c.back} onClick={onClick}>
      <X size={17} />
    </button>
  );
}
export function Heading({
  overview = false,
  onSettings,
}: {
  overview?: boolean;
  onSettings: () => void;
}) {
  const c = useXStrings(),
    state = useBridge((s) => s.state),
    f = useFormat();
  return (
    <header className={"home-header" + (overview ? "" : " lock-header")}>
      <div className={overview ? undefined : "lock-time"}>
        <p className={overview ? undefined : "lock-date"}>{state ? f.date(state.time) : ""}</p>
        {!overview && <time className="clock">{state ? f.time(state.time) : ""}</time>}
      </div>
      <div className="surface-nav">
        <button
          className="surface-link"
          onClick={() => {
            if (overview) {
              closeActionBoard();
              SystemShadeService.close();
              window.__OS__?.goHome();
            } else {
              openActionBoard();
              SystemShadeService.close();
            }
          }}
        >
          {overview ? c.homeLink : c.overviewLink}
        </button>
        <button
          className="circle refractive"
          aria-label={c.customize}
          onClick={onSettings}
        >
          <Settings2 size={18} />
        </button>
      </div>
    </header>
  );
}
export { AppBadge } from "./AppBadge";
export function Forward() {
  return <ChevronRight size={13} />;
}
export function openLock() {
  closeActionBoard();
  LockScreenService.unlock();
  SystemShadeService.open("notifications");
}
