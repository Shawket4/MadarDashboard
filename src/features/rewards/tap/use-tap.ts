/**
 * The tap card's reads and writes, over the generated client.
 *
 * Every write answers with the branch's whole `TapSettings`, so the answer
 * replaces the cached read: nothing is refetched. A refusal is said in a toast
 * in the server's words (`getErrorMessage`: a Free shop without Rewards reads
 * the upgrade sentence there).
 */
import { useQueryClient } from "@tanstack/react-query";

import { toast } from "@/components/ui/toast";
import {
  getGetLoyaltyTapSettingsQueryKey,
  useCreateLoyaltyTapStand,
  useDeleteLoyaltyTapStand,
  useGetLoyaltyTapSettings,
  usePutLoyaltyTapSettings,
  useRenewLoyaltyTapStand,
  useUpdateLoyaltyTapStand,
} from "@/data/api/generated/api";
import type { TapSettings } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";

import { tapSettingsParams } from "./util";

export function useTapSettings(branchId: string) {
  return useGetLoyaltyTapSettings(tapSettingsParams(branchId));
}

export function useTapActions() {
  const qc = useQueryClient();
  const mutation = {
    // Under the branch the ANSWER is for, never the branch on screen now: a
    // scope switch while a write was in flight used to cache branch A's
    // settings under branch B (sweep WEB-U11).
    onSuccess: (next: TapSettings) => {
      qc.setQueryData(getGetLoyaltyTapSettingsQueryKey(tapSettingsParams(next.branch_id)), next);
    },
    onError: (e: unknown) => {
      toast.error(getErrorMessage(e));
    },
  };
  const put = usePutLoyaltyTapSettings({ mutation });
  const create = useCreateLoyaltyTapStand({ mutation });
  const update = useUpdateLoyaltyTapStand({ mutation });
  const remove = useDeleteLoyaltyTapStand({ mutation });
  const renew = useRenewLoyaltyTapStand({ mutation });
  return {
    put,
    create,
    update,
    remove,
    renew,
    /** One write at a time: each answer is the whole settings, and the later one must win. */
    busy: put.isPending || create.isPending || update.isPending || remove.isPending || renew.isPending,
  };
}

export type TapActions = ReturnType<typeof useTapActions>;
