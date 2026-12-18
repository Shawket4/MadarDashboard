/**
 * Settings › Links page — the editor for the shop's own address.
 *
 * What the page ADDS is edited here: which buttons show and in what order, the
 * shop's own links, a line under its name, whether the card image is the
 * cover, and the "Visit us" branches. Whether a module CAN show is not: that is
 * the module's own switch (ordering channels, bookings, the rewards
 * programme), and this pane says where to find it rather than growing a second
 * one. The socials are the same fields the Brand pane edits — one map on the
 * organisation, saved from either place.
 *
 * The preview beside the form is the public page itself (`LinksPage`), reading
 * what is saved: the same component a customer gets, so it cannot drift.
 *
 * It is the first section of Settings › Links & QR codes
 * (`features/links-qr/links-qr-page.tsx`); the address's "QR code" button opens
 * the same live code, under the same output switches, as the codes section.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";
import { z } from "zod";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  Link2,
  Plus,
  QrCode,
  Trash2,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  getGetLinksPageQueryKey,
  getPublicOrgLinksQueryKey,
  orgLinksQr,
  useGetLinksPage,
  usePutLinksPage,
} from "@/data/api/generated/api";
import type {
  LinksPageBranchInput,
  LinksPageItem,
  LinksPageSettings,
} from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { Presence, useFlip, usePop, useShake } from "@/lib/motion";
import { useOrgId } from "@/hooks/use-org-id";
import {
  SocialLinksFields,
  socialLinksPatch,
  socialLinksSchema,
  socialLinksToForm,
  isHttpsUrl,
} from "@/features/orgs/social-links";
import { PaneHeader } from "@/features/settings/pane-header";
import { useQrDialog } from "@/features/qr/qr-dialog";
import { LinksPage } from "@/features/links/public/links-page";
import { Spinner } from "@/components/ui/spinner";
import { PaidFeatureLock } from "@/components/app/paid-feature-lock";
import { useHasFeature } from "@/hooks/use-plan";
import { OverflowText } from "@/components/ui/overflow-text";

const MAX_TAGLINE = 160;
const MAX_TITLE = 60;

const formSchema = (t: (k: string, d?: string) => string) =>
  z.object({
    tagline_en: z.string().max(MAX_TAGLINE),
    tagline_ar: z.string().max(MAX_TAGLINE),
    show_cover: z.boolean(),
    show_branches: z.boolean(),
    social: socialLinksSchema(t as never),
  });
type FormValues = z.infer<ReturnType<typeof formSchema>>;

/** A branch row as edited: the settings plus what the list shows. */
interface BranchDraft extends LinksPageBranchInput {
  name: string;
  address?: string | null;
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : undefined;

/**
 * The links page section. A paid shop gets the editor. A Free shop has no
 * links page (the paid `branding` feature): it sees the editor's sections
 * locked — nothing behind them is fetched, and the server refuses the links
 * page's own reads and writes. (The menu without prices, which every plan
 * has, is its own section on the same page.)
 */
export function LinksPageSection({ onReady }: { onReady?: () => void }) {
  const orgId = useOrgId() ?? "";
  const hasBranding = useHasFeature("branding");
  if (!hasBranding) return <FreeLinksSection onReady={onReady} />;
  return <PaidLinksPane orgId={orgId} onReady={onReady} />;
}

/** Calls `onReady` once the section has its final height (the page scrolls past it). */
function useReady(ready: boolean, onReady?: () => void) {
  useEffect(() => {
    if (ready) onReady?.();
  }, [ready, onReady]);
}

function FreeLinksSection({ onReady }: { onReady?: () => void }) {
  const { t } = useTranslation();
  useReady(true, onReady);
  return (
    <div className="space-y-4">
      <PaneHeader
        title={t("links.editor.title", "Links page")}
        description={t(
          "links.editor.desc",
          "The page your address opens on — for your Instagram bio, a QR on the counter, or a receipt.",
        )}
      />
      <PaidFeatureLock
        feature="branding"
        title={t("links.editor.lockedTitle", "Your links page")}
        preview={<LockedSections />}
      />
    </div>
  );
}

/** What the links page's editor holds, as a Free shop sees it: headings, no inputs. */
function LockedSections() {
  const { t } = useTranslation();
  const sections: [string, string][] = [
    [t("links.editor.address", "Your address"), t("links.editor.addressHint", "Put it in your bio, on a counter card, or on a receipt.")],
    [t("links.editor.about", "Under your name"), t("links.editor.aboutHint", "One line about your shop, in each language. Leave empty for none.")],
    [t("links.editor.buttons", "Buttons"), t("links.editor.buttonsHint", "In the order they show. The first one that's on is the big button.")],
    [t("links.editor.socials", "Social links"), t("links.editor.socialsHint", "Instagram, WhatsApp, your website.")],
    [t("links.editor.visit", "Show “Visit us”"), t("links.editor.visitHint", "Your branches, with directions and a call button.")],
  ];
  return (
    <div className="grid gap-2" data-testid="links-locked-sections">
      {sections.map(([title, hint]) => (
        <div key={title} className="rounded-lg border bg-card p-3">
          <CardHeading title={title} hint={hint} />
        </div>
      ))}
    </div>
  );
}

function PaidLinksPane({ orgId, onReady }: { orgId: string; onReady?: () => void }) {
  const { t } = useTranslation();
  const q = useGetLinksPage(orgId, { query: { enabled: !!orgId } });
  useReady(!q.isPending, onReady);

  if (q.isPending || !q.data) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }
  return <LinksEditor key={orgId} orgId={orgId} saved={q.data} t={t} />;
}

function LinksEditor({
  orgId,
  saved,
  t,
}: {
  orgId: string;
  saved: LinksPageSettings;
  t: ReturnType<typeof useTranslation>["t"];
}) {
  const queryClient = useQueryClient();
  const [items, setItems] = useState<LinksPageItem[]>(saved.items);
  const [branches, setBranches] = useState<BranchDraft[]>(() =>
    saved.branches.map((b) => ({
      branch_id: b.id,
      visible: b.visible,
      maps_url: b.maps_url ?? "",
      name: b.name,
      address: b.address,
    })),
  );
  const qr = useQrDialog({
    id: "org_links",
    scope: [orgId],
    fetch: (p) => orgLinksQr(orgId, p, {}),
    title: t("links.editor.qrTitle", "Links page code"),
  });
  // Bumped after a save so the preview re-reads the public page.
  const [previewKey, setPreviewKey] = useState(0);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema(t as never)),
    defaultValues: {
      tagline_en: saved.tagline_en ?? "",
      tagline_ar: saved.tagline_ar ?? "",
      show_cover: saved.show_cover,
      show_branches: saved.show_branches,
      social: socialLinksToForm(saved.social_links as never),
    },
  });

  // The server mints ids for new custom links; keep the draft in step after
  // a save so a second save does not duplicate them.
  useEffect(() => setItems(saved.items), [saved.items]);

  const modules = useMemo(
    () => new Map(saved.modules.map((m) => [m.kind, m])),
    [saved.modules],
  );

  const put = usePutLinksPage();
  // Inline editor, no dialog to close: Save answers "did it save?" itself.
  const saveRef = useRef<HTMLButtonElement>(null);
  const [savedN, setSavedN] = useState(0);
  const [failed, setFailed] = useState(0);
  usePop(saveRef, savedN);
  useShake(saveRef, failed);
  // Moved, added, removed: the buttons slide to their new places.
  const itemsRef = useRef<HTMLUListElement>(null);
  useFlip(itemsRef, items.map((it) => it.id ?? it.kind).join());

  const move = (i: number, by: -1 | 1) =>
    setItems((list) => {
      const j = i + by;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const patchItem = (i: number, patch: Partial<LinksPageItem>) =>
    setItems((list) => list.map((it, k) => (k === i ? { ...it, ...patch } : it)));
  const removeItem = (i: number) => setItems((list) => list.filter((_, k) => k !== i));
  const addCustom = () =>
    setItems((list) => [
      ...list,
      { kind: "custom", visible: true, id: newId(), title_en: "", title_ar: "", url: "" },
    ]);

  const customProblem = items.some(
    (it) =>
      it.kind === "custom" &&
      (!(it.title_en ?? "").trim() ||
        (it.title_en ?? "").length > MAX_TITLE ||
        (it.title_ar ?? "").length > MAX_TITLE ||
        !isHttpsUrl((it.url ?? "").trim())),
  );
  const mapsProblem = branches.some((b) => (b.maps_url ?? "").trim() && !isHttpsUrl((b.maps_url ?? "").trim()));

  const save = form.handleSubmit(async (values) => {
    if (customProblem || mapsProblem) {
      toast.error(t("links.editor.fixLinks", "Every link needs a title and a full https:// address."));
      setFailed((n) => n + 1);
      return;
    }
    try {
      await put.mutateAsync({
        id: orgId,
        data: {
          items: items.map((it) =>
            it.kind === "custom"
              ? {
                  ...it,
                  title_en: (it.title_en ?? "").trim(),
                  title_ar: (it.title_ar ?? "").trim() || null,
                  url: (it.url ?? "").trim(),
                }
              : { kind: it.kind, visible: it.visible },
          ),
          tagline_en: values.tagline_en.trim() || null,
          tagline_ar: values.tagline_ar.trim() || null,
          show_cover: values.show_cover,
          show_branches: values.show_branches,
          branches: branches.map((b) => ({
            branch_id: b.branch_id,
            visible: b.visible,
            maps_url: (b.maps_url ?? "").trim() || null,
          })),
          social_links: socialLinksPatch(values.social, saved.social_links as never),
        },
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getGetLinksPageQueryKey(orgId) }),
        queryClient.invalidateQueries({ queryKey: getPublicOrgLinksQueryKey({ org_id: orgId }) }),
      ]);
      setPreviewKey((k) => k + 1);
      toast.success(t("links.editor.saved", "Links page saved"));
      setSavedN((n) => n + 1);
    } catch (e) {
      toast.error(getErrorMessage(e));
      setFailed((n) => n + 1);
    }
  });

  const title = (it: LinksPageItem) =>
    it.kind === "custom"
      ? it.title_en?.trim() || t("links.editor.newLink", "New link")
      : t(`links.module.${it.kind}.title`);

  return (
    <div className="space-y-6">
      <PaneHeader
        title={t("links.editor.title", "Links page")}
        description={t(
          "links.editor.desc",
          "The page your address opens on — for your Instagram bio, a QR on the counter, or a receipt.",
        )}
        actions={
          <Button ref={saveRef} onClick={() => void save()} disabled={put.isPending}>
            {put.isPending ? <Spinner /> : null}
            {t("common.save", "Save")}
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Form {...form}>
          <form onSubmit={(e) => void save(e)} className="space-y-6">
            {/* Where it lives */}
            <Card className="py-0">
              <CardContent className="space-y-3 p-4">
                <CardHeading
                  title={t("links.editor.address", "Your address")}
                  hint={t("links.editor.addressHint", "Put it in your bio, on a counter card, or on a receipt.")}
                />
                {saved.public_url ? (
                  <>
                    <p
                      dir="ltr"
                      className="break-all rounded-lg border bg-secondary px-3 py-2.5 font-mono text-sm"
                    >
                      {saved.public_url}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          void navigator.clipboard
                            .writeText(saved.public_url!)
                            .then(() => toast.success(t("links.editor.copied", "Address copied")))
                        }
                      >
                        <Copy className="size-4" />
                        {t("links.editor.copy", "Copy")}
                      </Button>
                      <Button type="button" variant="outline" onClick={qr.show} disabled={qr.loading}>
                        {qr.loading ? <Spinner /> : <QrCode className="size-4" />}
                        {t("links.editor.qr", "QR code")}
                      </Button>
                      <Button type="button" variant="outline" asChild>
                        <a href={saved.public_url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="size-4" />
                          {t("links.editor.open", "Open")}
                        </a>
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {t(
                      "links.editor.noAddress",
                      "Your own address comes with the branding plan. The page is ready — it goes live the moment you have one.",
                    )}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Under the name */}
            <Card className="py-0">
              <CardContent className="grid gap-4 p-4">
                <CardHeading
                  title={t("links.editor.about", "Under your name")}
                  hint={t("links.editor.aboutHint", "One line about your shop, in each language. Leave empty for none.")}
                />
                <FormField
                  control={form.control}
                  name="tagline_en"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("links.editor.taglineEn", "Line under your name (English)")}</FormLabel>
                      <FormControl>
                        <Input {...field} maxLength={MAX_TAGLINE} dir="ltr" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="tagline_ar"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("links.editor.taglineAr", "Line under your name (Arabic)")}</FormLabel>
                      <FormControl>
                        <Input {...field} maxLength={MAX_TAGLINE} dir="rtl" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="show_cover"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between gap-3 rounded-lg border p-3">
                      <div>
                        <FormLabel>{t("links.editor.cover", "Use your card image as the cover")}</FormLabel>
                        <p className="text-xs text-muted-foreground">
                          {saved.card_image_url
                            ? t("links.editor.coverHint", "The wide photo from your Brand settings. Off, the band is your colour.")
                            : t("links.editor.coverNone", "Upload a card image under Brand to use one.")}
                        </p>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* The buttons */}
            <Card className="py-0">
              <CardContent className="space-y-3 p-4">
                <CardHeading
                  title={t("links.editor.buttons", "Buttons")}
                  hint={t(
                    "links.editor.buttonsHint",
                    "In the order they show. The first one that's on is the big button.",
                  )}
                />
                <ul ref={itemsRef} className="divide-y rounded-lg border">
                  {items.map((it, i) => {
                    const status = it.kind === "custom" ? null : modules.get(it.kind);
                    const unavailable = status ? !status.available : false;
                    return (
                      <li key={it.id ?? it.kind} className="flex flex-col gap-3 p-3">
                        <div className="flex items-center gap-2">
                          <div className="flex flex-col">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-7"
                              aria-label={t("links.editor.up", "Move up")}
                              disabled={i === 0}
                              onClick={() => move(i, -1)}
                            >
                              <ArrowUp className="size-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-7"
                              aria-label={t("links.editor.down", "Move down")}
                              disabled={i === items.length - 1}
                              onClick={() => move(i, 1)}
                            >
                              <ArrowDown className="size-4" />
                            </Button>
                          </div>
                          <div className="min-w-0 flex-1">
                            <OverflowText as="p" className="text-sm font-medium">{title(it)}</OverflowText>
                            <p className="truncate text-xs text-muted-foreground">
                              {it.kind === "custom"
                                ? it.url || t("links.editor.customHint", "Your own link")
                                : unavailable
                                  ? t(`links.editor.off.${it.kind}`)
                                  : status?.branch_names.length
                                    ? status.branch_names.join(" · ")
                                    : t("links.editor.available", "On")}
                            </p>
                          </div>
                          {it.kind === "custom" ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={t("links.editor.remove", "Remove link")}
                              onClick={() => removeItem(i)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          ) : null}
                          <Switch
                            checked={it.visible && !unavailable}
                            disabled={unavailable}
                            onCheckedChange={(v) => patchItem(i, { visible: v })}
                            aria-label={t("links.editor.show", { name: title(it), defaultValue: "Show {{name}}" })}
                          />
                        </div>
                        {it.kind === "custom" ? (
                          <div className="grid gap-2 sm:grid-cols-2">
                            <Input
                              value={it.title_en ?? ""}
                              maxLength={MAX_TITLE}
                              placeholder={t("links.editor.titleEn", "Title (English)")}
                              onChange={(e) => patchItem(i, { title_en: e.target.value })}
                              dir="ltr"
                            />
                            <Input
                              value={it.title_ar ?? ""}
                              maxLength={MAX_TITLE}
                              placeholder={t("links.editor.titleAr", "Title (Arabic)")}
                              onChange={(e) => patchItem(i, { title_ar: e.target.value })}
                              dir="rtl"
                            />
                            <Input
                              className="sm:col-span-2"
                              value={it.url ?? ""}
                              placeholder="https://"
                              inputMode="url"
                              spellCheck={false}
                              onChange={(e) => patchItem(i, { url: e.target.value })}
                              dir="ltr"
                              aria-invalid={!!(it.url ?? "").trim() && !isHttpsUrl((it.url ?? "").trim())}
                            />
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
                <Button type="button" variant="outline" onClick={addCustom}>
                  <Plus className="size-4" />
                  <Link2 className="size-4" />
                  {t("links.editor.addLink", "Add your own link")}
                </Button>
              </CardContent>
            </Card>

            {/* Socials — the organisation's one map, shared with Brand. */}
            <Card className="py-0">
              <CardContent className="p-4">
                <SocialLinksFields />
              </CardContent>
            </Card>

            {/* Visit us */}
            <Card className="py-0">
              <CardContent className="space-y-3 p-4">
                <FormField
                  control={form.control}
                  name="show_branches"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between gap-3">
                      <div>
                        <FormLabel>{t("links.editor.visit", "Show “Visit us”")}</FormLabel>
                        <p className="text-xs text-muted-foreground">
                          {t("links.editor.visitHint", "Your branches, with directions and a call button.")}
                        </p>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <Presence show={form.watch("show_branches") && branches.length > 0} initial={false}>
                  <ul className="divide-y rounded-lg border">
                    {branches.map((b, i) => (
                      <li key={b.branch_id} className="flex flex-col gap-2.5 p-3">
                        <div className="flex items-center gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium">{b.name}</p>
                            {b.address ? (
                              <p className="text-xs text-muted-foreground">{b.address}</p>
                            ) : null}
                          </div>
                          <Switch
                            checked={b.visible}
                            aria-label={t("links.editor.show", { name: b.name, defaultValue: "Show {{name}}" })}
                            onCheckedChange={(v) =>
                              setBranches((list) => list.map((x, k) => (k === i ? { ...x, visible: v } : x)))
                            }
                          />
                        </div>
                        <Input
                          disabled={!b.visible}
                          value={b.maps_url ?? ""}
                          placeholder={t("links.editor.maps", "Google Maps link (optional)")}
                          inputMode="url"
                          spellCheck={false}
                          dir="ltr"
                          aria-invalid={!!(b.maps_url ?? "").trim() && !isHttpsUrl((b.maps_url ?? "").trim())}
                          onChange={(e) =>
                            setBranches((list) =>
                              list.map((x, k) => (k === i ? { ...x, maps_url: e.target.value } : x)),
                            )
                          }
                        />
                      </li>
                    ))}
                  </ul>
                </Presence>
              </CardContent>
            </Card>
          </form>
        </Form>

        {/* The page itself, as saved. */}
        <aside className="xl:sticky xl:top-4 xl:self-start">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {t("links.editor.preview", "Preview (as saved)")}
          </p>
          <div className="relative h-[720px] overflow-y-auto overflow-x-hidden rounded-[28px] border-[6px] border-foreground/10 bg-background">
            <LinksPage key={previewKey} orgId={orgId} />
          </div>
        </aside>
      </div>

      {qr.dialog}
    </div>
  );
}

/** A card's title and one line under it — every card in the pane opens the same way. */
function CardHeading({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="space-y-0.5">
      <p className="text-sm font-semibold">{title}</p>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
