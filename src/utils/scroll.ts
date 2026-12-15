// the main content area is the only part of the app that scrolls (see AppLayout)
export const PAGE_SCROLL_ID = "app-content";

// e.g. after a table moves to another page, so the new rows start from the top
export const scrollPageToTop = () => {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  document
    .getElementById(PAGE_SCROLL_ID)
    ?.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
};
