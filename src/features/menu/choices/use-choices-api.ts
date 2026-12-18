/**
 * The new choice editor's API. The generated client (regenerated in phase 2
 * from the backend's openapi.json) names these hooks after the handlers of
 * contract §2: `useListChoices`, `useGetChoice`, `useCreateChoice`,
 * `usePutChoice`, `usePreviewChoice`, `useListChoiceTemplates`,
 * `useDeleteChoice`. Their models are cast to this feature's own types
 * (`choice-doc.ts`) at THIS one boundary, nowhere else.
 *
 * Assumed orval variable shapes: create `{ data }`, put `{ id, data }`,
 * preview `{ data, params: { lang } }`, delete `{ id }`.
 */
import { useCallback } from "react";

import {
  useCreateChoice,
  getChoice,
  useDeleteChoice,
  useGetChoice,
  useListChoices,
  useListChoiceTemplates,
  usePreviewChoice,
  usePutChoice,
} from "@/data/api/generated/api";
import { queryClient } from "@/data/api/query";
import { useAttemptKeys } from "@/lib/attempt-key";
import { invalidateCatalog } from "../util";
import type { ChoiceDoc, ChoicePreview, ChoiceSummary, Problem, TemplateOffer } from "./choice-doc";

/**
 * Does the backend have the choices API? `GET /choice-templates` answered 200
 * (the feature probe). A success is asked once per session. A failure (404 /
 * 405 / a network error: an older backend, or a deploy in flight) is NOT kept:
 * it is stale at once, so the next mount of a component that calls this asks
 * again. Until then the old group editor stays. An older backend that answers
 * 404 simply falls back on every mount, which is cheap.
 */
export function useChoicesApiAvailable(): boolean {
  const q = useListChoiceTemplates(undefined, {
    query: {
      retry: false,
      staleTime: (query) => (query.state.status === "success" ? Infinity : 0),
      gcTime: Infinity,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  });
  return q.isSuccess;
}

/** Templates that fit (and why the others do not), for a new choice; `itemId` = opened from that drink. */
export function useChoiceTemplates(itemId: string | undefined, enabled: boolean) {
  const q = useListChoiceTemplates(itemId ? { item_id: itemId } : undefined, { query: { enabled, staleTime: 60_000 } });
  return { ...q, data: q.data as unknown as TemplateOffer[] | undefined };
}

/** Every shared choice (and the private ones of `itemId`), for "Copy another choice". */
export function useChoiceSummaries(orgId: string | null, itemId: string | undefined, enabled: boolean) {
  const q = useListChoices({ org_id: orgId ?? "", ...(itemId ? { item_id: itemId } : {}) }, { query: { enabled: enabled && !!orgId } });
  return { ...q, data: q.data as unknown as ChoiceSummary[] | undefined };
}

/** One choice, whole. Never cached across opens: a stale revision would only earn a 409. */
export function useChoiceDoc(id: string | null, enabled = true) {
  const q = useGetChoice(id ?? "", { query: { enabled: enabled && !!id, staleTime: 0, gcTime: 0 } });
  return { ...q, data: q.data as unknown as ChoiceDoc | undefined };
}

/** A choice fetched by id on demand ("Copy another choice"). */
export async function fetchChoice(id: string): Promise<ChoiceDoc> {
  return (await getChoice(id)) as unknown as ChoiceDoc;
}

/** Everything a save changes: the choices, the groups the old pages list, the menu and the studio. */
export const invalidateChoices = () => {
  void queryClient.invalidateQueries({
    predicate: (q) => {
      const k = q.queryKey[0];
      return typeof k === "string" && (k.startsWith("/choices") || k.startsWith("/choice-templates") || k.startsWith("/modifier-groups"));
    },
  });
  void invalidateCatalog();
  void queryClient.invalidateQueries({
    predicate: (q) => {
      const k = q.queryKey[0];
      return typeof k === "string" && (k.startsWith("/studio") || k.startsWith("/menu-price-overrides") || k.startsWith("/pricing"));
    },
  });
};

/** One Save: `POST /choices` (new) or `PUT /choices/{id}` with the revision that was read. */
export function useSaveChoice() {
  const create = useCreateChoice();
  const put = usePutChoice();
  // One key per create, kept across its retries while the editor is open (its body mounts once per opening):
  // a create whose answer was lost and is pressed again is answered with the first, never a second choice
  // (sweep T4). An edited document is another act, with a key of its own.
  const keys = useAttemptKeys();
  const save = useCallback(
    async (doc: ChoiceDoc): Promise<ChoiceDoc> => {
      let saved: unknown;
      if (doc.id) {
        saved = await put.mutateAsync({ id: doc.id, data: doc as never });
      } else {
        saved = await create.mutateAsync({ data: { ...doc, client_ref: keys.keyFor(doc) } as never });
        keys.settle(doc);
      }
      invalidateChoices();
      return saved as unknown as ChoiceDoc;
    },
    [create, put, keys],
  );
  return { save, saving: create.isPending || put.isPending };
}

/** `POST /choices/preview?lang=`: the sheets, the problems and a stock sample. Writes nothing. */
export function usePreview() {
  const m = usePreviewChoice();
  const preview = useCallback(
    async (doc: ChoiceDoc, lang: string): Promise<ChoicePreview> =>
      (await m.mutateAsync({ data: doc as never, params: { lang } })) as unknown as ChoicePreview,
    [m],
  );
  return preview;
}

export function useRemoveChoice() {
  const m = useDeleteChoice();
  return useCallback(
    async (id: string) => {
      await m.mutateAsync({ id });
      invalidateChoices();
    },
    [m],
  );
}

/** What a refused save says: `CHOICE_INVALID` carries the blocking problems, `CHOICE_CHANGED` is a 409. */
export function choiceRefusal(err: unknown): { code: string | null; problems: Problem[] } {
  const data = (err as { response?: { data?: { code?: unknown; vars?: { problems?: unknown } } } })?.response?.data;
  const code = typeof data?.code === "string" ? data.code : null;
  const problems = code === "CHOICE_INVALID" && Array.isArray(data?.vars?.problems) ? (data.vars.problems as Problem[]) : [];
  return { code, problems };
}
