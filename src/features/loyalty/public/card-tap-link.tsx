/**
 * "Use this phone at the tap stand", on the member's card.
 *
 * A shop with tap to identify recognises a phone by a link made at sign-up or
 * on the `/tapped` page. A member whose card predates that, or who opens it in
 * another browser, makes the link here in one press: holding the card's link
 * is holding its code, which is what the teller scans anyway.
 *
 * The server says where this browser stands (`CardView.tap_linked`):
 *   absent  the shop has taps off: nothing is drawn, the page is as it was
 *   false   the button
 *   true    one quiet line, no button
 *
 * It links and says so. It never taps: ringing the till takes the stand.
 */
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Smartphone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/data/api/errors";
import { useLoyaltyCardTapLink } from "@/data/api/generated/api";

export function CardTapLink({ token, linked }: { token: string; linked: boolean | null | undefined }) {
  const { t } = useTranslation();
  const link = useLoyaltyCardTapLink();
  const [linkedHere, setLinkedHere] = useState(false);

  if (linked === null || linked === undefined) return null;

  if (linked || linkedHere) {
    return (
      <p className="flex items-center gap-2 text-[13px] leading-snug text-muted-foreground">
        <Check aria-hidden className="size-4 shrink-0" />
        {t("loyalty.tap.phoneReady", "This phone is set up for the tap stand.")}
      </p>
    );
  }

  return (
    <Button
      variant="outline"
      className="h-11 w-full rounded-xl"
      loading={link.isPending}
      onClick={() =>
        link.mutate(
          { token },
          {
            onSuccess: (result) => {
              if (result.linked) setLinkedHere(true);
            },
            onError: (e) => {
              toast.error(getErrorMessage(e));
            },
          },
        )
      }
    >
      <Smartphone aria-hidden />
      {t("loyalty.tap.useThisPhone", "Use this phone at the tap stand")}
    </Button>
  );
}
