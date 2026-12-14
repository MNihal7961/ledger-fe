import { theme, type ThemeConfig } from "antd";

export const palette = {
  primary: "#2563eb", // blue-600
  primaryHover: "#3b82f6", // blue-500
  primaryActive: "#1d4ed8", // blue-700
  primaryBg: "#eff6ff", // blue-50

  success: "#16a34a",
  warning: "#d97706",
  error: "#dc2626",

  foreground: "#0f172a", // main text, slate-900
  muted: "#64748b", // secondary text, slate-500
  border: "#e2e8f0", // slate-200
  canvas: "#f8fafc", // page background, slate-50
  surface: "#ffffff", // cards, header, sider
} as const;

export const fontFamily =
  "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const antdTheme: ThemeConfig = {
  algorithm: theme.defaultAlgorithm, // light; dark algorithm is never used
  token: {
    colorPrimary: palette.primary,
    colorPrimaryHover: palette.primaryHover,
    colorPrimaryActive: palette.primaryActive,
    colorPrimaryBg: palette.primaryBg,
    colorInfo: palette.primary,
    colorLink: palette.primary,
    colorSuccess: palette.success,
    colorWarning: palette.warning,
    colorError: palette.error,

    colorTextBase: palette.foreground,
    colorBgBase: palette.surface,
    colorBgLayout: palette.canvas,
    colorBorder: palette.border,
    colorBorderSecondary: palette.border,

    fontFamily,
    fontSize: 14,
    borderRadius: 6, // same as Tailwind rounded-md
  },
  components: {
    Layout: {
      headerBg: palette.surface,
      siderBg: palette.surface,
      bodyBg: palette.canvas,
    },
    Menu: {
      // 8px from the sidebar edges, as the branch switcher above it.
      itemMarginInline: 8,
      itemBorderRadius: 8,
      // An open section keeps the sidebar's white instead of a grey band.
      subMenuItemBg: palette.surface,
    },
  },
};
