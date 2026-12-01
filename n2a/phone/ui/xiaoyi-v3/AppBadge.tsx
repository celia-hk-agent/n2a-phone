import React, { useState } from "react";
import { AppWindow, Calendar, Mail } from "lucide-react";
import { appNames } from "./res/apps";
import { appIcons, resolveAppIconId } from "./res/appIcons";

/** Local brand artwork; unknown/system sources remain neutral, never another brand. */
export function AppBadge({ appId = "assistant", compact = false }: {
  appId?: string;
  compact?: boolean;
}) {
  const id = resolveAppIconId(appId);
  const src = appIcons[id];
  const [failedSource, setFailedSource] = useState<string>();
  const image = src && failedSource !== src;
  const Fallback = id === "email" ? Mail : id === "calendar" ? Calendar : AppWindow;
  return (
    <span className={`app-badge${compact ? " app-badge-compact" : ""}`}
      data-app={id} data-artwork={image ? "true" : "false"} aria-hidden="true">
      {image ? <img src={src} alt="" title={appNames[id] ?? appId} draggable={false}
        decoding="async" onError={() => setFailedSource(src)} /> : <Fallback size={18} />}
    </span>
  );
}
