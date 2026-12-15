// Chart colours. Checked with the data-viz palette validator (light surface):
// in/out pass the colour-blind and normal-vision separation checks; orange is under
// 3:1 on white, so every chart also has a legend and a table view. The ageing ramp is
// one hue, light to dark, checked as an ordinal ramp.

export const CHART_COLORS = {
  /** Money in: income, cash in. Matches the app's primary blue. */
  moneyIn: "#2563eb",
  /** Money out: expenses, cash out. */
  moneyOut: "#f47230",
  /** De-emphasised history in sparklines. */
  muted: "#94a3b8",
  grid: "#eef2f6",
  baseline: "#cbd5e1",
  ink: "#0f172a",
  inkMuted: "#64748b",
  surface: "#ffffff",
  hover: "rgba(15, 23, 42, 0.04)",
} as const;

/** 0–30, 31–60, 61–90, over 90 days: older is darker. */
export const AGEING_COLORS = ["#84b9f3", "#338ced", "#1b64be", "#0e3d7e"];

/** Text inside each ageing block: near-black on the light steps, white on the dark. */
export const AGEING_TEXT = ["#0b0b0b", "#0b0b0b", "#ffffff", "#ffffff"];

export const AXIS_TICK = { fill: CHART_COLORS.inkMuted, fontSize: 12 };
