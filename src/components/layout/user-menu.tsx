import type { ReactNode } from "react";
import { LogOut, UserRound } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { endServerSession } from "@/data/api/server-session";
import { useAuthStore } from "@/data/stores/auth.store";
import { initials } from "@/lib/format";
import { OverflowText } from "@/components/ui/overflow-text";

/** `children`: more items above Sign out (Rewards by Madar adds its links). */
export function UserMenu({ children }: { children?: ReactNode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);

  const onSignOut = () => {
    endServerSession(useAuthStore.getState().token);
    signOut();
    navigate({ to: "/login" });
  };

  const fallback = initials(user?.name);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="rounded-full" aria-label={t("common.account", "Account")}>
          <Avatar className="size-8">
            <AvatarFallback className="bg-primary text-xs text-primary-foreground">
              {fallback || <UserRound className="size-4" />}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <OverflowText className="font-medium">{user?.name}</OverflowText>
          {user?.email ? <OverflowText className="text-xs font-normal text-muted-foreground">{user.email}</OverflowText> : null}
          {user?.role ? (
            <span className="mt-1 text-xs font-normal text-muted-foreground">{t(`roles.${user.role}`, user.role)}</span>
          ) : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {children ? (
          <>
            {children}
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuItem
          onClick={onSignOut}
          className="text-destructive focus:bg-destructive/10 focus:text-destructive"
        >
          <LogOut className="size-4" />
          {t("nav.signOut", "Sign Out")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
