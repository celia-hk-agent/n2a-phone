import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { createDisplayPreferenceStorage, displayPreferenceKey, mergeDisplayPreferences } from './preferenceStorage';
const displayStorage=createDisplayPreferenceStorage(()=>{
  if(typeof window==='undefined')return undefined;
  // Same-origin Studio owns durable presentation settings. The phone's App storage stays in memory.
  return window.parent.localStorage;
});
export const moduleKeys = [
  "following",
  "work",
  "finance",
  "life",
  "agenda",
  "activity",
] as const;
export type ModuleKey = (typeof moduleKeys)[number];
export const useXPreferences = create(
  persist<{
    compact: boolean;
    hidden: boolean;
    largeText: boolean;
    reduceTransparency: boolean;
    modules: Record<ModuleKey, boolean>;
  }>(
    () => ({
      compact: false,
      hidden: false,
      largeText: false,
      reduceTransparency: false,
      modules: {
        following: true,
        work: true,
        finance: true,
        life: true,
        agenda: true,
        activity: true,
      },
    }),
    { name: displayPreferenceKey, version: 1,
      storage:createJSONStorage(()=>displayStorage),
      merge:mergeDisplayPreferences,
      partialize:({compact,hidden,largeText,reduceTransparency,modules})=>({compact,hidden,largeText,reduceTransparency,modules}),
    },
  ),
);
