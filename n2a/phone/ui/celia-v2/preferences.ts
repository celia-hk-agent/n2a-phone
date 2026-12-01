import { create } from "zustand";
import { persist } from "zustand/middleware";
type Modules = Record<
  "work" | "life" | "travel" | "following" | "agenda" | "activity",
  boolean
>;
/** Presentation preferences only. This store never changes execution authority. */
export const useV2Preferences = create(
  persist<{ compact: boolean; hidden: boolean; modules: Modules }>(
    () => ({
      compact: false,
      hidden: false,
      modules: {
        work: true,
        life: true,
        travel: true,
        following: true,
        agenda: true,
        activity: true,
      },
    }),
    { name: "n2a-celia-v2-preferences", version: 1 },
  ),
);
