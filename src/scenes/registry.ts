import type React from "react";
import { DioramaDemoScene } from "./DioramaDemoScene";
import { GlowDemoScene } from "./GlowDemoScene";
import { StockClamped, StockCrack, StockDamper, StockHook, StockQuestion, StockSmall, StockToday, StockWind } from "./StockbridgeScenes";
import type { SceneProps } from "./types";

/** Add your own scenes here, then reference the key in script.json as {"component": "YourScene"}. */
export const REGISTRY: Record<string, React.FC<SceneProps>> = {
  DioramaDemo: DioramaDemoScene,
  GlowDemo: GlowDemoScene,
  StockHook,
  StockWind,
  StockSmall,
  StockCrack,
  StockClamped,
  StockQuestion,
  StockDamper,
  StockToday,
};
