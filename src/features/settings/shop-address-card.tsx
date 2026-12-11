/**
 * The shop's own web addresses — the thing a manager actually needs from the
 * branding tier and the one thing the dashboard never told them.
 *
 * Copy buttons rather than links: these are going onto a menu, a receipt
 * footer, an Instagram bio and a window sticker, so what matters is getting
 * the exact string out of the page and into somewhere else. They open too,
 * because seeing it is how you believe it.
 */
import { useState } from "react";
import { Check, Copy, ExternalLink, Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { env } from "@/data/config/env";

import { publicRootDomain, shopAddresses, type ShopAddress } from "./shop-address";

/** Label and one line of "what is this for", per surface. */
function useLabels(): Record<ShopAddress["key"], { title: string; hint: string }> {
  const { t } = useTranslation();
  return {
    links: {
      title: t("settings.address.links", "Links page"),
      hint: t(
        "settings.address.linksHint",
        "Your main address — for your Instagram bio or a QR on the counter. Everything below is one tap from it.",
      ),
    },
    menu: {
      title: t("settings.address.menu", "Menu"),
      hint: t("settings.address.menuHint", "Your menu to browse, for a QR code on the table."),
    },
    order: {
      title: t("settings.address.order", "Online ordering"),
      hint: t("settings.address.orderHint", "Where customers order for pickup or delivery."),
    },
    rewards: {
      title: t("settings.address.rewards", "Rewards card"),
      hint: t("settings.address.rewardsHint", "Where customers sign up and get their wallet card."),
    },
    book: {
      title: t("settings.address.book", "Bookings"),
      hint: t("settings.address.bookHint", "Where guests reserve a table."),
    },
  };
}

export function ShopAddressCard({
  slug,
  customBranding,
}: {
  slug?: string | null;
  customBranding: boolean;
}) {
  const { t } = useTranslation();
  const labels = useLabels();
  const [copied, setCopied] = useState<string | null>(null);

  const root = publicRootDomain(
    env.VITE_API_URL,
    typeof window === "undefined" ? undefined : window.location.hostname,
  );
  const addresses = shopAddresses(slug, root);

  // Off the tier there is no subdomain, and in local development there is no
  // domain to make one under. Both cases say nothing rather than print an
  // address that does not resolve.
  if (!customBranding || addresses.length === 0) return null;

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      setTimeout(() => setCopied((c) => (c === url ? null : c)), 2000);
    } catch {
      toast.error(t("common.copyFailed", "Copy failed"));
    }
  };

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex items-start gap-2.5">
          <Globe aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div className="space-y-1">
            <h3 className="text-base font-semibold">{t("settings.address.title", "Your web address")}</h3>
            <p className="text-sm text-muted-foreground">
              {t(
                "settings.address.hint",
                "Your customer pages are on your own address. These are safe to print — they do not change.",
              )}
            </p>
          </div>
        </div>

        <ul className="space-y-2">
          {addresses.map(({ key, url }) => (
            <li
              key={key}
              className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border bg-secondary/40 p-3"
            >
              {/* `min-w-0` is load-bearing: a flex child defaults to
                  `min-width:auto`, so a long address refuses to shrink and
                  pushes the buttons off the card instead of truncating. */}
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">{labels[key].title}</p>
                {/* The address itself reads left-to-right even in Arabic — a
                    URL is not prose, and bidi reordering makes it wrong. */}
                <p dir="ltr" className="truncate font-mono text-sm" title={url}>
                  {url}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{labels[key].hint}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => void copy(url)}
                  aria-label={t("common.copy", "Copy")}
                >
                  {copied === url ? (
                    <Check className="size-4 text-[color-mix(in_oklch,var(--color-success)_60%,var(--color-foreground))]" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  asChild
                  aria-label={t("common.open", "Open")}
                >
                  <a href={url} target="_blank" rel="noreferrer noopener">
                    <ExternalLink className="size-4" />
                  </a>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
