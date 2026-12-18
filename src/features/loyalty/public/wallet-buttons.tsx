/**
 * One "Add to Wallet" badge, aimed at the wallet this device actually has.
 *
 * A customer does not think in platforms; they think "put this on my phone". So
 * one badge leads and the other, when there is one, stays reachable as a quiet
 * line underneath — detection is a guess, and a wrong guess has to be
 * recoverable in one tap.
 *
 * The badges are Apple's, Google's and Samsung's own artwork (see
 * `public/wallet/README.md` for the swap). Both vendors forbid recolouring or stretching theirs, which is
 * why this sets a HEIGHT and lets the width follow, and why the image is not
 * styled beyond that.
 *
 * The cases that actually happen, in order of how often:
 *  - the device's wallet is configured — one badge, done;
 *  - the device's wallet is NOT configured but another is — the badge is
 *    demoted to a line, because an Apple badge is no use to an Android phone;
 *  - none is configured — nothing at all.
 *
 * A Galaxy has TWO wallets (Samsung's and Google's), so "the device's wallet"
 * is a preference list rather than one answer (`walletPreference`): Samsung
 * leads when the phone says it is a Samsung, and Google is the line under it.
 * Samsung is never offered to an Apple device — the link does nothing there.
 *
 * None of these show a QR any more. The code lives on the CARD, above, where
 * both wallet passes also put it: it is what the till scans, it works on every
 * device, and it should not appear only in the cases where we failed to offer a
 * wallet.
 *
 * ## The Apple badge is slow, and the page says so
 * The Google save is a redirect to Google — instant. The Apple one downloads a
 * pass the server signs per member, and a bare link to that is seconds of
 * nothing, which reads as "broken" at a counter. So the tap starts a download
 * the PAGE owns (`usePassDownload`, in `card-page.tsx`): the card above comes
 * alive while the pass is fetched (`card-press.tsx`), and this panel carries
 * the words — "Making your card…", then "Opening Wallet…" as the browser is
 * sent to the now-warm URL, or a way to try again when it will not come.
 */
import { useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";

import { chromeEscapeUrl, detectInAppBrowser } from "./detect-inapp";
import { walletPreference, type WalletKind } from "./detect-wallet";
import type { PassDownload } from "./use-pass-download";

interface Props {
  passes: {
    apple_url?: string | null;
    google_url?: string | null;
    samsung_url?: string | null;
    any?: boolean;
  };
  /** The Apple pass download the page owns; the badge only starts it. */
  pass: PassDownload;
}

/** The quiet line the other wallet gets. */
const LINE =
  "rounded text-[13px] text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

const BADGE: Record<WalletKind, { src: string; alt: string }> = {
  apple: { src: "/wallet/add-to-apple-wallet.svg", alt: "Add to Apple Wallet" },
  google: { src: "/wallet/add-to-google-wallet.svg", alt: "Add to Google Wallet" },
  samsung: { src: "/wallet/add-to-samsung-wallet.svg", alt: "Add to Samsung Wallet" },
};

/** The badge as a link, at the vendors' minimum tap height, focus-ringed like every other control. */
function Badge({
  kind,
  href,
  className = "",
  onClick,
}: {
  kind: WalletKind;
  href: string;
  className?: string;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  // The artwork is a file someone has to drop in (Samsung's is downloaded
  // from its partner portal, see `public/wallet/README.md`). Until it is there
  // the badge is plain words rather than a broken image — still a button that
  // works, only not a branded one.
  const [broken, setBroken] = useState(false);
  return (
    <a
      href={href}
      onClick={onClick}
      aria-label={BADGE[kind].alt}
      className={`inline-block rounded-lg focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${className}`}
    >
      {broken ? (
        <span className="flex h-full items-center rounded-lg bg-foreground px-5 text-[15px] font-medium text-background">
          {BADGE[kind].alt}
        </span>
      ) : (
        /* Height set, width free: every vendor's guidelines forbid stretching. */
        <img
          src={BADGE[kind].src}
          alt={BADGE[kind].alt}
          className="block h-full w-auto"
          onError={() => setBroken(true)}
        />
      )}
    </a>
  );
}

/**
 * The Apple badge with its own weather: the badge when idle, the card being
 * made while the pass downloads, "opening" as it is handed over, and a plain
 * way back when it fails.
 */
function ApplePassBadge({
  href,
  pass: { phase, start },
  className = "",
}: {
  href: string;
  pass: PassDownload;
  className?: string;
}) {
  const { t } = useTranslation();

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // Modifier clicks are the customer asking for a tab; let the link be one.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    start();
  };

  if (phase === "idle") return <Badge kind="apple" href={href} className={className} onClick={onClick} />;

  if (phase === "failed") {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 text-center">
        <p className="max-w-[30ch] text-[15px] leading-snug">
          {t("loyalty.passFailed", "We couldn't make your card just now.")}
        </p>
        <Button variant="outline" size="lg" onClick={start} className="rounded-full">
          {t("loyalty.passRetry", "Try again")}
        </Button>
      </div>
    );
  }

  // The words. The picture is the card above, which the page is pressing.
  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-3 rounded-full border border-border/70 bg-card pe-5 ps-4 shadow-sm ${className}`}
    >
      <span
        aria-hidden
        className={`size-2.5 shrink-0 rounded-full bg-primary ${
          phase === "making" ? "motion-safe:animate-pulse" : ""
        }`}
      />
      <span className="text-[15px] font-medium leading-none">
        {phase === "making"
          ? t("loyalty.passMaking", "Making your card…")
          : t("loyalty.passOpening", "Opening Wallet…")}
      </span>
    </div>
  );
}

/** The demoted Apple link — the same download, so the same weather, in a line. */
function ApplePassLine({
  href,
  pass: { phase, start },
  className = "",
}: {
  href: string;
  pass: PassDownload;
  className?: string;
}) {
  const { t } = useTranslation();

  if (phase === "failed") {
    return (
      <span role="alert" className="text-center text-[13px] leading-snug text-muted-foreground">
        {t("loyalty.passFailed", "We couldn't make your card just now.")}{" "}
        <button
          type="button"
          onClick={start}
          className="rounded text-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {t("loyalty.passRetry", "Try again")}
        </button>
      </span>
    );
  }
  if (phase !== "idle") {
    return (
      <span role="status" aria-live="polite" className="text-[13px] text-muted-foreground">
        {phase === "making"
          ? t("loyalty.passMaking", "Making your card…")
          : t("loyalty.passOpening", "Opening Wallet…")}
      </span>
    );
  }
  return (
    <a
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        start();
      }}
      className={className}
    >
      {t("loyalty.useAppleInstead", "Use Apple Wallet instead")}
    </a>
  );
}

/** The other wallets' quiet lines, in words the customer recognises. */
function OtherLine({ kind, href, pass }: { kind: WalletKind; href: string; pass: PassDownload }) {
  const { t } = useTranslation();
  if (kind === "apple") return <ApplePassLine href={href} pass={pass} className={LINE} />;
  return (
    <a href={href} className={LINE}>
      {kind === "google"
        ? t("loyalty.useGoogleInstead", "Use Google Wallet instead")
        : t("loyalty.useSamsungInstead", "Use Samsung Wallet instead")}
    </a>
  );
}

export function WalletButtons({ passes, pass }: Props) {
  const { t } = useTranslation();
  const urls: Record<WalletKind, string | null> = {
    apple: passes.apple_url ?? null,
    google: passes.google_url ?? null,
    samsung: passes.samsung_url ?? null,
  };
  const preferred = walletPreference();
  // Samsung's link does nothing on an Apple device, so it is not offered there
  // even as a line.
  const onApple = preferred[0] === "apple";
  const available = (["apple", "google", "samsung"] as const).filter(
    (k) => urls[k] && !(onApple && k === "samsung"),
  );

  // No wallet configured for this tenant. The card above already carries the
  // code, so there is nothing to add rather than something to apologise for.
  if (available.length === 0) return null;

  // iOS inside an in-app browser never reaches here: `src/loyalty/main.tsx`
  // replaces the whole page, because a pkpass cannot install from a webview.
  // What remains is Android, where the save link loads but asks for a Google
  // sign-in the webview cannot satisfy.
  const inApp = detectInAppBrowser();

  // Android: the Google save link loads but demands a Google sign-in the
  // webview cannot satisfy. `intent://` hands it to Chrome, which already has
  // the customer signed in, and falls back to the plain link without Chrome.
  // Samsung's link is handed over the same way: a webview cannot open the
  // Wallet app, Chrome (or Samsung Internet) can.
  const href = (kind: WalletKind) => {
    const url = urls[kind]!;
    return inApp?.android && kind !== "apple" ? chromeEscapeUrl(url) : url;
  };

  const lead = (kind: WalletKind, className: string) =>
    kind === "apple" ? (
      <ApplePassBadge href={urls.apple!} pass={pass} className={className} />
    ) : (
      <Badge kind={kind} href={href(kind)} className={className} />
    );

  // The device has wallets but none we can serve — an Android phone with no
  // Google Wallet configured, most often. Leading with an Apple badge there
  // would be worse than useless, so the card leads: its code works on every
  // device and is what the till scans anyway. The other wallet's badge stays,
  // smaller, for the customer who knows they want it.
  if (preferred.length > 0 && !preferred.some((k) => urls[k])) {
    return (
      <div className="flex flex-col items-center gap-3">
        <p className="text-center text-[13px] leading-snug text-muted-foreground">
          {t("loyalty.noWalletHere", "Show this code at the counter — it works without a wallet app.")}
        </p>
        {lead(available[0]!, "h-11")}
      </div>
    );
  }

  // Otherwise the device's best wallet leads; a single configured wallet
  // always leads, because a badge that works beats a badge that matches the
  // device. The device's OTHER wallets come next among the lines (Google under
  // Samsung on a Galaxy), then whatever else is configured.
  const primary: WalletKind = preferred.find((k) => urls[k]) ?? available[0]!;
  const rank = (k: WalletKind) => {
    const i = preferred.indexOf(k);
    return i < 0 ? preferred.length : i;
  };
  const others = available.filter((k) => k !== primary).sort((a, b) => rank(a) - rank(b));

  return (
    <div className="flex flex-col items-center gap-3">
      {lead(primary, "h-[52px]")}
      {others.map((k) => (
        <OtherLine key={k} kind={k} href={k === "apple" ? urls.apple! : href(k)} pass={pass} />
      ))}
    </div>
  );
}
