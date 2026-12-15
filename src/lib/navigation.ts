export function normalizeArthaPath(path: string): string {
  const [pathname] = path.split("?");
  if (!pathname || pathname === "/") return "/";
  return pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}

export function navigateArtha(path: string) {
  if (typeof window === "undefined") return;
  window.history.pushState({}, "", path);
  window.dispatchEvent(new CustomEvent("artha:navigate", { detail: path }));
  window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
}
