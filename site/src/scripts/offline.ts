// The site from one archive (sw/sw.ts): once this page has loaded, the service worker fetches
// every file a visit needs as one file and from then on answers the site's requests from it,
// offline included. Where a browser cannot run one (an in-app browser on iPhone, some private
// windows), nothing changes. Never in development: a worker installed on a port keeps
// answering there.
export function initOffline(): void {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const start = () =>
    void navigator.serviceWorker
      .register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => registration.active?.postMessage("unpack"))
      .catch(() => {});
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}
