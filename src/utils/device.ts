export interface DeviceInfo {
  browser: string;
  os: string;
  mobile: boolean;
}

// Order matters: Edge and Opera also say "Chrome", and Chrome also says "Safari".
const BROWSERS: [RegExp, string][] = [
  [/Edg\//, "Edge"],
  [/OPR\//, "Opera"],
  [/Firefox\//, "Firefox"],
  [/Chrome\//, "Chrome"],
  [/Safari\//, "Safari"],
];

const SYSTEMS: [RegExp, string][] = [
  [/iPhone|iPad|iPod/, "iOS"],
  [/Android/, "Android"],
  [/Windows/, "Windows"],
  [/Mac OS X|Macintosh/, "macOS"],
  [/CrOS/, "ChromeOS"],
  [/Linux/, "Linux"],
];

const match = (ua: string, table: [RegExp, string][]): string =>
  table.find(([pattern]) => pattern.test(ua))?.[1] ?? "Unknown";

/** Browser and OS of this device, for "Chrome on macOS" labels. Display only. */
export const getCurrentDevice = (
  ua: string = navigator.userAgent,
): DeviceInfo => ({
  browser: match(ua, BROWSERS),
  os: match(ua, SYSTEMS),
  mobile: /Mobi|Android|iPhone|iPad/.test(ua),
});
