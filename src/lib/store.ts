import { create } from "zustand";

export type Tier = "high" | "mid" | "low";
export type SceneState = "pending" | "live" | "static";

type State = {
  /** pending until capability detection runs; static = no WebGL, show stills */
  scene: SceneState;
  tier: Tier;
  reduced: boolean;
  /** 0..1 progress of the assets the first view needs */
  loaded: number;
  ready: boolean;
  /** index into SECTIONS of the section under the viewport centre */
  section: number;
  menu: boolean;
  /** toolkit: the tool being shown, the piece stepped up to, the piece under the pointer, the piece the tour has reached */
  tech: string | null;
  world: number | null;
  hover: number | null;
  stop: number;
  epoch: number;
  epochPinned: boolean;
  set: (s: Partial<Omit<State, "set">>) => void;
};

export const useStore = create<State>((set) => ({
  scene: "pending",
  tier: "mid",
  reduced: false,
  loaded: 0,
  ready: false,
  section: 0,
  menu: false,
  tech: null,
  world: null,
  hover: null,
  stop: 0,
  epoch: 0,
  epochPinned: false,
  set,
}));
