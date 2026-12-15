import { Typography } from "antd";
import type { FC } from "react";
import AppLogo from "./AppLogo.tsx";
import "./AppWordmark.scss";

interface AppWordmarkProps {
  // height of the L tile in px, the text scales with it
  size?: number;
  // white tile with a blue L, for blue backgrounds
  inverse?: boolean;
  className?: string;
}

// the L tile reads with "edger" as "Ledger"; the text takes the parent's colour
const AppWordmark: FC<AppWordmarkProps> = ({
  size = 32,
  inverse = false,
  className,
}) => (
  // role="img" so screen readers say "Ledger" once, not "Ledger edger"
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
