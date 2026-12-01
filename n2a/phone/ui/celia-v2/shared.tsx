import React from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Signal,
  Wifi,
  BatteryMedium,
  Sparkles,
} from "lucide-react";
import * as TimeService from "../../../os/TimeService";
import { useLocale } from "../../../os/locale";
import { useOsStateStore } from "../../../os/OsStateStore";
import { SystemShadeService } from "../../../os/SystemShadeService";
import { LockScreenService } from "../../../os/LockScreenService";
import { closeActionBoard } from "../../mobile/boardState";
import { openAssistant, closeAssistant } from "../../mobile/assistantState";
import { useV2Strings } from "./res/strings";

export function useFormat() {
  const locale = useLocale() === "en" ? "en-US" : "zh-CN";
  return {
    locale,
    time: (ts: number) =>
      TimeService.fromTimestamp(ts).toLocaleTimeString(locale, {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
    date: (ts: number) =>
      TimeService.fromTimestamp(ts).toLocaleDateString(locale, {
        month: "long",
        day: "numeric",
        weekday: "short",
      }),
  };
}
export function Status({ time }: { time: number }) {
  const f = useFormat(),
    c = useV2Strings(),
    battery = useOsStateStore((s) => s.hardware.battery.percent),
    wifi = useOsStateStore((s) => s.settings.global.wifiEnabled);
  return (
    <div className="v2-status">
      <time>{f.time(time)}</time>
      <span aria-label={c.signal}>
        <Signal size={14} />
        {wifi && <Wifi size={15} />}
        <BatteryMedium size={22} />
        <small>{battery}%</small>
      </span>
    </div>
  );
}
export function Composer() {
  const c = useV2Strings();
  return (
    <button className="v2-composer" onClick={openAssistant} title={c.askHint}>
      <Sparkles size={21} />
      <span>{c.ask}</span>
      <ArrowUpRight size={19} />
    </button>
  );
}
export function Back({ onClick }: { onClick: () => void }) {
  const c = useV2Strings();
  return (
    <button className="v2-icon" aria-label={c.back} onClick={onClick}>
      <ArrowLeft size={18} />
    </button>
  );
}
export function useSourceNavigation() {
  return (appId: string, route?: string) => {
    closeAssistant();
    closeActionBoard();
    SystemShadeService.close();
    LockScreenService.unlock();
    window.__OS__?.openApp(appId, route);
  };
}
