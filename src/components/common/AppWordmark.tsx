import { Typography } from "antd";
import type { FC } from "react";
import AppLogo from "./AppLogo.tsx";
import "./AppWordmark.scss";

interface AppWordmarkProps {
  /** Height of the L tile in px; the text scales with it. */
  size?: number;
  /** White tile with a blue L, for use on blue backgrounds. */
  inverse?: boolean;
  className?: string;
}

/**
 * The L tile followed by "edger", read together as "Ledger".
 * The text takes its colour from the parent, so it works on light and blue backgrounds.
 */
const AppWordmark: FC<AppWordmarkProps> = ({
  size = 32,
  inverse = false,
  className,
}) => (
  // role="img" makes screen readers say "Ledger" once, not "Ledger edger".
  <div
    className={className ? `app-wordmark ${className}` : "app-wordmark"}
    role="img"
    aria-label="Ledger"
  >
    <AppLogo size={size} inverse={inverse} />
    <Typography.Text
      className="app-wordmark-text"
      style={{ fontSize: Math.round(size * 0.7) }}
    >
      edger
    </Typography.Text>
  </div>
);

export default AppWordmark;
