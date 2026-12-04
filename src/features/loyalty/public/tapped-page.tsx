/**
 * `/tapped/<code>?r=<outcome>`: what a phone shows after it touched a stand.
 *
 * The tag holds the API's own address; the server rings the till (or not) and
 * always answers with a redirect here, the outcome in `r`. So this page only
 * REPORTS a tap. It never makes one: it has no request to the tag's address,
 * on load, on reload or from a button (`tapped-page.test.tsx` pins it).
 *
 * One tap carries the whole way (owner, 2026-12-04). A phone the stand does
 * not know is sent here with `r=link`, and the SERVER remembers that tap for
 * ten minutes. When the phone is then proved here, the link's own answer says
 * what became of the tap (`tap.outcome`): the server rang the till itself.
 * Nobody is told to tap again unless that tap had run out.
 *
 * What it does ask: the stand (is it live, whose shop, is this browser linked
 * to a member), the shop's name and colours through the join page's own read,
 * and, for a phone the stand does not know, the shared WhatsApp code and then
 * the link. The link lives in an HttpOnly cookie the page never reads; the
 * calls go to this origin's `/api`, so the browser sends it by itself.
 *
 *   r=sent | waiting | cooldown | busy | offline | off   a sentence, nothing to do
 *   r=link    number ─▶ WhatsApp code ─▶ linked: the waiting tap's outcome
 *                                      └▶ no card at this shop: the join page,
 *                                         which rings the till when it is done
 *   linked    "Not <name>?" unlinks this phone and goes to r=link's step
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AxiosError } from "axios";
import { AlertCircle, Check, CreditCard, Hourglass, Smartphone, WifiOff, type LucideIcon } from "lucide-react";

import { resolveBrand, type ResolvedBrand } from "@/components/loyalty-card/card-brand";
import { Button } from "@/components/ui/button";
import { toast, useErrorToast } from "@/components/ui/toast";
import { getErrorMessage } from "@/data/api/errors";
import {
  useLoyaltyJoinInfo,
  useLoyaltyTapLink,
  useLoyaltyTapStand,
  useLoyaltyTapUnlink,
} from "@/data/api/generated/api";
import type { TapStandInfo } from "@/data/api/generated/models";
import { clearDeviceToken } from "@/features/public-shell/guest";
import { PhoneVerify } from "@/features/public-shell/phone-verify";
import { acceptingSentCode, useOtpTransport } from "@/features/public-shell/use-phone-otp";

import { PageNotice, PageSkeleton } from "./page-shell";
import { isStandCode, tapOutcome, type TapOutcome } from "./tap-outcome";

export function TappedPage({ code, outcome }: { code: string; outcome: TapOutcome }) {
  const { t, i18n } = useTranslation();
  // A code of another shape is no stand: nothing is asked about it.
  const valid = isStandCode(code);
  const stand = useLoyaltyTapStand(code, { query: { enabled: valid } });
  const branchId = stand.data?.active ? (stand.data.branch_id ?? undefined) : undefined;
  // The shop's name and colours, from the read the join page makes for the
  // same branch. A page without them still says what happened.
  const shop = useLoyaltyJoinInfo({ branch_id: branchId }, { query: { enabled: !!branchId } });
  const lang = i18n.resolvedLanguage ?? "en";
  const brand = useMemo(() => (shop.data ? resolveBrand(shop.data.brand, lang) : null), [shop.data, lang]);

  // The tab names the shop, as every loyalty page's does.
  useEffect(() => {
    if (brand) document.title = `${brand.programName} · ${brand.orgName}`;
  }, [brand]);

  if (valid && (stand.isLoading || (!!branchId && shop.isLoading))) return <PageSkeleton />;

  if (valid && !stand.data) {
    // Reading the stand again is not a tap: it rings nothing.
    return (
      <PageNotice
        title={t("loyalty.couldntLoad", "We couldn't load this page")}
        body={t("loyalty.couldntLoadBody", "Check your connection and try again.")}
        onRetry={() => void stand.refetch()}
      />
    );
  }

  if (!stand.data?.active || !branchId) return <Off brand={brand} />;

  return <Tapped code={code} outcome={outcome} stand={stand.data} branchId={branchId} brand={brand} />;
}

/** An unknown, retired or switched-off stand, and `r=off`: one sentence for all of them. */
function Off({ brand, children }: { brand: ResolvedBrand | null; children?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <PageNotice
      brand={brand}
      eyebrow={brand?.orgName}
      icon={AlertCircle}
      title={t("loyalty.tap.offTitle", "This stand isn't active.")}
      body={t("loyalty.tap.offBody", "Show your card's code to the cashier.")}
    >
      {children}
    </PageNotice>
  );
}

type Step = "outcome" | "link" | "linked" | "noCard";

function Tapped({
  code,
  outcome,
  stand,
  branchId,
  brand,
}: {
  code: string;
  outcome: TapOutcome;
  stand: TapStandInfo;
  branchId: string;
  brand: ResolvedBrand | null;
}) {
  const { t } = useTranslation();
  // Who this phone is linked to, as far as this page knows: the server's
  // answer, then whatever linking or unlinking here made of it.
  const [member, setMember] = useState<{ name: string | null } | null>(stand.linked ? { name: stand.name ?? null } : null);
  // `r=link` on a phone that is linked by now (a reload after linking) has
  // nothing left to prove.
  const [step, setStep] = useState<Step>(outcome === "link" ? (stand.linked ? "linked" : "link") : "outcome");
  // What the tap came to: the address's word, or the server's answer once the
  // tap that was waiting for this phone has been rung.
  const [shown, setShown] = useState<TapOutcome>(outcome);
  // The stand went away while the phone was being proved.
  const [gone, setGone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Also as a toast: the inline copy may be under the keyboard.
  useErrorToast(error);
  // A new attempt starts the phone step afresh.
  const [attempt, setAttempt] = useState(0);

  const link = useLoyaltyTapLink();
  const unlink = useLoyaltyTapUnlink();
  const shared = useOtpTransport();
  const transport = useMemo(() => acceptingSentCode(shared), [shared]);

  const linkPhone = async (phone: string, deviceToken: string | null) => {
    setError(null);
    try {
      // The proof is always asked for here (`otpRequired`), so there is a token.
      const result = await link.mutateAsync({ data: { code, phone, device_token: deviceToken ?? "" } });
      if (result.linked) {
        setMember({ name: result.name ?? null });
        const rung = result.tap ? tapOutcome(`?r=${result.tap.outcome}`) : null;
        if (rung && rung !== "link" && rung !== "off") {
          // The server rang the till with the tap that brought them here.
          setShown(rung);
          setStep("outcome");
        } else {
          setStep("linked");
        }
      } else {
        setStep("noCard");
      }
    } catch (e) {
      const status = e instanceof AxiosError ? e.response?.status : undefined;
      if (status === 401) {
        // The proof this device held ran out: forget it, or the code would be
        // skipped again and the page would loop.
        clearDeviceToken(phone);
        setAttempt((n) => n + 1);
        setError(t("loyalty.tap.proveAgain", "We couldn't confirm that number. Enter it again and we'll send you a code."));
        return;
      }
      if (status === 404) {
        setGone(true);
        return;
      }
      setError(getErrorMessage(e));
    }
  };

  const forget = () =>
    unlink.mutate(
      { params: { code } },
      {
        onSuccess: () => {
          setMember(null);
          setError(null);
          setAttempt((n) => n + 1);
          setStep("link");
        },
        onError: (e) => {
          toast.error(getErrorMessage(e));
        },
      },
    );

  const notYou = member ? (
    <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
      <span dir="auto">
        {member.name
          ? t("loyalty.tap.notName", { name: member.name, defaultValue: "Not {{name}}?" })
          : t("loyalty.tap.notYou", "Not you?")}
      </span>
      <Button variant="link" size="sm" className="h-auto p-0 text-[13px]" loading={unlink.isPending} onClick={forget}>
        {t("loyalty.tap.unlink", "Unlink this phone")}
      </Button>
    </p>
  ) : null;

  if (gone) return <Off brand={brand} />;

  if (step === "link") {
    return (
      <PageNotice
        brand={brand}
        eyebrow={brand?.orgName}
        icon={Smartphone}
        title={t("loyalty.tap.linkTitle", "This phone isn't linked to a card yet.")}
        body={t("loyalty.tap.linkBody", "Confirm your WhatsApp number once and the stand will know this phone from then on.")}
      >
        <div className="flex w-full flex-col gap-3 text-start">
          <PhoneVerify
            key={attempt}
            otpRequired
            transport={transport}
            onVerified={(phone, token) => void linkPhone(phone, token)}
            busy={link.isPending}
            copy={{
              title: t("loyalty.tap.phoneTitle", "Your WhatsApp number"),
              hint: t("loyalty.tap.phoneHint", "The number your card is under. We'll send a code there to confirm it's yours."),
              sent: (phone) => t("loyalty.codeSentAnnounce", { phone, defaultValue: "We sent a code to {{phone}} on WhatsApp." }),
              submitLabel: t("loyalty.sendMeACode", "Send me a code"),
            }}
          />
          {error ? (
            <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
              <AlertCircle className="size-3.5 shrink-0" aria-hidden />
              {error}
            </p>
          ) : null}
        </div>
      </PageNotice>
    );
  }

  if (step === "linked") {
    // Linked, and that is all: the stand is tapped by hand, never from here.
    return (
      <PageNotice
        brand={brand}
        eyebrow={brand?.orgName}
        icon={Check}
        title={
          member?.name
            ? t("loyalty.tap.doneTitle", { name: member.name, defaultValue: "Done, {{name}}." })
            : t("loyalty.tap.doneTitleNoName", "Done.")
        }
        body={t("loyalty.tap.doneBody", "Tap the stand again.")}
      >
        {notYou}
      </PageNotice>
    );
  }

  if (step === "noCard") {
    return (
      <PageNotice
        brand={brand}
        eyebrow={brand?.orgName}
        icon={CreditCard}
        title={t("loyalty.tap.noCardTitle", "This number has no card here yet.")}
        body={t("loyalty.tap.noCardBody", "Get your card and it goes straight on the till.")}
      >
        <div className="flex flex-col items-center gap-3">
          <Button asChild size="lg" className="rounded-full">
            <a href={`/join/${encodeURIComponent(branchId)}`}>{t("loyalty.getMyCard", "Get my card")}</a>
          </Button>
          <Button variant="link" size="sm" className="h-auto p-0 text-muted-foreground" onClick={() => setStep("link")}>
            {t("loyalty.tap.otherNumber", "Use another number")}
          </Button>
        </div>
      </PageNotice>
    );
  }

  if (shown === "off" || shown === "link") return <Off brand={brand}>{notYou}</Off>;

  const said: Record<Exclude<TapOutcome, "off" | "link">, { icon: LucideIcon; title: string; body: string }> = {
    sent: {
      icon: Check,
      title: t("loyalty.tap.sentTitle", "Your card is on the till."),
      body: member?.name
        ? t("loyalty.tap.sentBodyName", { name: member.name, defaultValue: "{{name}}, the cashier can see it now." })
        : t("loyalty.tap.onTillBody", "The cashier can see it now."),
    },
    waiting: {
      icon: Check,
      title: t("loyalty.tap.waitingTitle", "Your card is already on the till."),
      body: t("loyalty.tap.onTillBody", "The cashier can see it now."),
    },
    cooldown: {
      icon: Hourglass,
      title: t("loyalty.tap.cooldownTitle", "You just tapped."),
      body: t("loyalty.tap.cooldownBody", "Give it a moment and tap again."),
    },
    busy: {
      icon: Hourglass,
      title: t("loyalty.tap.busyTitle", "The till is busy."),
      body: t("loyalty.tap.busyBody", "Tap again in a moment."),
    },
    offline: {
      icon: WifiOff,
      title: t("loyalty.tap.offlineTitle", "The till isn't connected right now."),
      body: t("loyalty.tap.offlineBody", "Show your card's code to the cashier instead."),
    },
  };
  const now = said[shown];

  return (
    <PageNotice brand={brand} eyebrow={brand?.orgName} icon={now.icon} title={now.title} body={now.body}>
      {notYou}
    </PageNotice>
  );
}
