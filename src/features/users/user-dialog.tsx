import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";
import { z } from "zod";

import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { createUser, suggestPin, updateUser, useListOrgs } from "@/data/api/generated/api";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import type { UserPublic, UserRole } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useAuthStore } from "@/data/stores/auth.store";
import { invalidateUsers } from "./util";
import { latinDigits } from "@/components/inputs/time";

import {
  asTillCloseReport, ownTillCloseReport, tillCloseLabel, tillCloseSentence, tillCloseVersionNote, TILL_CLOSE_REPORTS,
} from "@/features/till-close/rule";

/** "Follow the branch" in the till-report select: the person keeps no setting of their own. */
const FOLLOW = "follow";

/** Who can close a till, so whose own till-report setting means something. Not kitchen (no till), not super admin. */
const TILL_CLOSE_ROLES: UserRole[] = ["teller", "waiter", "branch_manager", "org_admin"];
const canCloseTill = (r: UserRole) => TILL_CLOSE_ROLES.includes(r);

const ALL_ROLES: UserRole[] = ["super_admin", "org_admin", "branch_manager", "teller", "waiter", "kitchen"];

/** The two credentials are INDEPENDENT, not alternatives: a PIN signs someone in
 *  at a till, an email + password signs them in to the dashboard, and under
 *  architecture E an owner or a branch manager works a till too. The form used
 *  to show only one of the two, keyed on the role, which is why Tasbeeh
 *  (org_admin) and "One Ninety" (branch_manager) have no PIN in production and
 *  cannot sign in on a tablet at all. Both are always offered now; the role only
 *  decides which one is REQUIRED. */
const POS_ROLES: UserRole[] = ["teller", "waiter", "kitchen"];

/** The roles the dialog offers. A kitchen has no accounts: a kitchen screen is
 *  set up once with a code from the branch plan and stays signed in. Someone
 *  who already has the role keeps it; nobody new is given it. */
export function rolesOffered(currentRole: UserRole | undefined, editingRole: UserRole | undefined, plan?: string | null): UserRole[] {
  const roles: UserRole[] =
    currentRole === "super_admin" ? ALL_ROLES
      : currentRole === "branch_manager" ? ["teller", "waiter", "kitchen"]
        : ALL_ROLES.filter((r) => r !== "super_admin");
  const offered = editingRole === "kitchen" ? roles : roles.filter((r) => r !== "kitchen");
  // The waiter app is not on the Free plan (no waiter devices): nobody new is given the role.
  return plan === "free" && editingRole !== "waiter" ? offered.filter((r) => r !== "waiter") : offered;
}
const isPosRole = (r: UserRole) => POS_ROLES.includes(r);

/** The server's rule (`PASSWORD_TOO_SHORT`), as signup already had it. */
export const PASSWORD_MIN = 8;

/** The Role field's options: what may be given, plus the person's own role, so
 *  the field always shows what they are (a branch manager's own row used to
 *  show an empty Role, their role not being one they may give). */
export function roleChoices(offered: UserRole[], current: UserRole | undefined): UserRole[] {
  return current && !offered.includes(current) ? ALL_ROLES.filter((r) => r === current || offered.includes(r)) : offered;
}

interface Props {
  orgId: string;
  user: UserPublic | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

export function UserDialog({ orgId, user, open, onOpenChange }: Props) {
  const { t } = useTranslation();
  const editing = !!user;
  const [busy, setBusy] = useState(false);
  // One client_ref per new account across retries: a save whose answer never
  // came is that account, never a second one (sweep T4). The act includes the
  // credentials (in memory only; the server keeps no hash of them).
  const keys = useDialogAttemptKeys(open);
  const currentRole = useAuthStore((s) => s.user?.role);
  const myId = useAuthStore((s) => s.user?.id);
  const isSuperAdmin = currentRole === "super_admin";
  // Editing your own account: the server refuses a change of your own role or
  // switching yourself off, so neither is offered.
  const self = !!user && !!myId && user.id === myId;

  const { data: orgs = [] } = useListOrgs(undefined, { query: { enabled: isSuperAdmin && !editing } });

  const plan = useAuthStore((s) => s.plan);
  const availableRoles = useMemo(
    () => roleChoices(rolesOffered(currentRole, user?.role, plan), user?.role),
    [currentRole, user?.role, plan],
  );

  const schema = useMemo(
    () =>
      z
        .object({
          // Trimmed before the check: a name of only spaces is no name (the
          // server refuses it too, NAME_REQUIRED).
          name: z.string().trim().min(1, t("common.requiredField", "This field is required")),
          email: z.string().email(t("common.invalidEmail", "Invalid email")).optional().or(z.literal("")),
          phone: z.string().optional(),
          role: z.enum(["super_admin", "org_admin", "branch_manager", "teller", "waiter", "kitchen"]),
          org_id: z.string().optional(),
          // A NEWLY issued PIN is six digits and unique across the org
          // (POS_SIGNIN_OVERHAUL.md §3). Existing shorter PINs keep working —
          // this only ever validates a PIN being SET.
          pin: z.string().regex(/^\d{6}$/, t("users.pinError6", "PIN must be 6 digits")).optional().or(z.literal("")),
          password: z
            .string()
            .optional()
            // Counted in characters, as the server counts them (an emoji is one, not two).
            .refine((p) => !p || [...p].length >= PASSWORD_MIN, t("users.passwordMin8", "Password must be at least 8 characters")),
          is_active: z.boolean(),
          // With a new password on edit: end their till (PIN) sessions too.
          end_till: z.boolean(),
          // "Till report after close": follow the branch, or this person's own setting.
          till_close_report: z.enum(["follow", "show", "hide"]),
        })
        // Both credentials are offered to everyone; the role decides which one
        // is required. On edit, a blank credential means "keep the current one".
        .superRefine((v, ctx) => {
          if (isPosRole(v.role)) {
            if (!editing && !v.pin) {
              ctx.addIssue({ path: ["pin"], code: z.ZodIssueCode.custom, message: t("users.pinRequired", "PIN is required") });
            }
            if (v.password && !v.email) {
              ctx.addIssue({ path: ["email"], code: z.ZodIssueCode.custom, message: t("users.emailRequired", "Email is required") });
            }
          } else {
            if (!v.email) {
              ctx.addIssue({ path: ["email"], code: z.ZodIssueCode.custom, message: t("users.emailRequired", "Email is required") });
            }
            if (!editing && !v.password) {
              ctx.addIssue({ path: ["password"], code: z.ZodIssueCode.custom, message: t("users.passwordRequired", "Password is required") });
            }
          }
        }),
    [t, editing],
  );
  type Values = z.infer<typeof schema>;

  const form = useForm<z.input<typeof schema>, unknown, Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", phone: "", role: "teller", org_id: orgId, pin: "", password: "", is_active: true, end_till: false, till_close_report: "follow" },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        name: user?.name ?? "",
        email: user?.email ?? "",
        phone: user?.phone ?? "",
        role: (user?.role as UserRole) ?? (currentRole === "branch_manager" ? "teller" : "teller"),
        org_id: user?.org_id ?? orgId,
        pin: "",
        password: "",
        is_active: user?.is_active ?? true,
        end_till: false,
        till_close_report: ownTillCloseReport(user?.till_close_report) ?? FOLLOW,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user, orgId]);

  const submit = async (v: Values) => {
    setBusy(true);
    // Send whichever credentials were filled in. They are independent: a person
    // may hold a PIN for the till AND an email + password for the dashboard.
    // A blank field is left out, which on edit means "keep what is there".
    const email = v.email || null;
    const cred = {
      ...(v.pin ? { pin: v.pin } : {}),
      ...(v.password ? { password: v.password } : {}),
    };
    // A new password ends their dashboard sessions (yours too, but not the one
    // you are on); their till sessions only when the box is ticked.
    const endTill = !!v.password && v.end_till;
    try {
      if (user) {
        await updateUser(user.id, {
          name: v.name, email, phone: v.phone || null,
          ...(self ? {} : { role: v.role, is_active: v.is_active }),
          ...cred,
          ...(endTill ? { end_till_sessions: true } : {}),
          // Only when changed: absent keeps, null follows the branch.
          ...(canCloseTill(v.role) && v.till_close_report !== (ownTillCloseReport(user.till_close_report) ?? FOLLOW)
            ? { till_close_report: v.till_close_report === FOLLOW ? null : v.till_close_report }
            : {}),
        });
      } else {
        const act = {
          name: v.name, role: v.role, org_id: (isSuperAdmin ? v.org_id : orgId) || orgId,
          email, phone: v.phone || null, ...cred,
        };
        await createUser({ ...act, client_ref: keys.keyFor(act) });
        keys.settle(act);
      }
      void invalidateUsers();
      toast.success(
        !editing
          ? t("users.createdToast", "User created")
          : !v.password
            ? t("users.updatedToast", "User updated")
            : self
              ? endTill
                ? t("users.passwordChangedSelfTill", "Password changed. Your other devices and the till were signed out.")
                : t("users.passwordChangedSelf", "Password changed. Your other devices were signed out.")
              : endTill
                ? t("users.passwordChangedOtherTill", { name: v.name, defaultValue: "Password changed. {{name}} was signed out of the dashboard and the till." })
                : t("users.passwordChangedOther", { name: v.name, defaultValue: "Password changed. {{name}} was signed out of the dashboard." }),
      );
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  // The server picks a PIN nobody in the org is using: it fingerprints
  // candidates, so it can answer "is this free" without ever storing plaintext.
  // The PIN is shown once, in the clear, because the admin has to read it out.
  const [suggesting, setSuggesting] = useState(false);
  const generatePin = async () => {
    setSuggesting(true);
    try {
      const { pin } = await suggestPin();
      form.setValue("pin", pin, { shouldValidate: true });
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSuggesting(false);
    }
  };

  const selectedRole = form.watch("role");
  const pos = isPosRole(selectedRole);
  const newPassword = !!form.watch("password");
  const tillReport = form.watch("till_close_report");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? t("users.editTitle", "Edit User") : t("users.newTitle", "New User")}</DialogTitle>
          <DialogDescription>{t("users.subtitle", "Manage staff accounts and access")}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4">
            <FormField control={form.control} name="name" render={({ field }) => (
              <FormItem><FormLabel>{t("users.fullName", "Full Name")}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
            )} />

            {/* Role first — it decides which credential the rest of the form asks for. */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField control={form.control} name="role" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("users.role", "Role")}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange} disabled={self}>
                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>{availableRoles.map((r) => <SelectItem key={r} value={r}>{t(`roles.${r}`, r)}</SelectItem>)}</SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              {isSuperAdmin && !editing ? (
                <FormField control={form.control} name="org_id" render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("users.org", "Organization")}</FormLabel>
                    <Select value={field.value ?? ""} onValueChange={field.onChange}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>{orgs.map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}</SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              ) : (
                <FormField control={form.control} name="phone" render={({ field }) => (
                  <FormItem><FormLabel>{t("users.phone", "Phone")}</FormLabel><FormControl><Input {...field} value={field.value ?? ""} /></FormControl><FormMessage /></FormItem>
                )} />
              )}
            </div>
            {isSuperAdmin && !editing ? (
              <FormField control={form.control} name="phone" render={({ field }) => (
                <FormItem><FormLabel>{t("users.phone", "Phone")}</FormLabel><FormControl><Input {...field} value={field.value ?? ""} /></FormControl><FormMessage /></FormItem>
              )} />
            ) : null}

            {/* Both credentials, always. The role decides which is required. */}
            <FormField control={form.control} name="pin" render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {pos ? t("users.pin6", "PIN (6 digits)") : t("users.pinOptional", "Till PIN (optional)")}
                </FormLabel>
                <div className="flex items-center gap-2">
                  <FormControl><Input type="text" inputMode="numeric" maxLength={6} {...field} value={field.value ?? ""} onChange={(e) => field.onChange(latinDigits(e.target.value).replace(/\D/g, ""))} placeholder={editing ? "••••••" : ""} /></FormControl>
                  <Button type="button" variant="outline" loading={suggesting} onClick={generatePin}>
                    {t("users.generatePin", "Generate")}
                  </Button>
                </div>
                <FormMessage />
              </FormItem>
            )} />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField control={form.control} name="email" render={({ field }) => (
                <FormItem>
                  <FormLabel>{pos ? t("users.emailOptional", "Email (optional)") : t("auth.email", "Email")}</FormLabel>
                  <FormControl><Input type="email" {...field} value={field.value ?? ""} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="password" render={({ field }) => (
                <FormItem>
                  <FormLabel>{pos ? t("users.passwordOptional", "Password (optional)") : t("auth.password", "Password")}</FormLabel>
                  <FormControl><Input type="password" {...field} value={field.value ?? ""} placeholder={editing ? t("users.leaveBlank", "Leave blank to keep") : ""} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
            {editing && newPassword ? (
              <FormField control={form.control} name="end_till" render={({ field }) => (
                <FormItem className="flex items-start gap-3 rounded-lg bg-muted p-3">
                  <FormControl><Checkbox checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} className="mt-0.5" /></FormControl>
                  <div className="grid gap-1">
                    <FormLabel>
                      {self
                        ? t("users.endTillSelf", "Also sign me out of the till")
                        : t("users.endTillOther", { name: user?.name, defaultValue: "Also sign {{name}} out of the till" })}
                    </FormLabel>
                    <FormDescription className="text-xs">{t("users.endTillHint", "Dashboard sessions on other devices end either way.")}</FormDescription>
                  </div>
                </FormItem>
              )} />
            ) : null}
            <p className="text-xs text-muted-foreground">
              {pos
                ? t("users.posCredHint2", "The PIN signs them in at a till. Add an email and password only if they also use the dashboard.")
                : t("users.dashCredHint2", "The email and password sign them in to the dashboard. Add a PIN if they also work a till.")}
            </p>
            {editing && canCloseTill(selectedRole) ? (
              <FormField control={form.control} name="till_close_report" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("tillClose.title", "Till report after close")}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value={FOLLOW}>{t("tillClose.followBranchPlain", "Follow the branch")}</SelectItem>
                      {TILL_CLOSE_REPORTS.map((v) => <SelectItem key={v} value={v}>{tillCloseLabel(t, v)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {tillReport !== FOLLOW ? (
                    <FormDescription>
                      {t("tillClose.hintOwn", "Own setting, it wins: {{sentence}}", { sentence: tillCloseSentence(t, asTillCloseReport(tillReport)) })}
                    </FormDescription>
                  ) : (
                    <FormDescription>{t("tillClose.hintFollowsBranches", "Follows each branch's setting.")}</FormDescription>
                  )}
                  <FormDescription>{tillCloseVersionNote(t)}</FormDescription>
                </FormItem>
              )} />
            ) : null}
            {editing && !self ? (
              <FormField control={form.control} name="is_active" render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-lg bg-muted p-3">
                  <div><FormLabel>{t("users.activeAccount", "Active Account")}</FormLabel><p className="text-xs text-muted-foreground">{t("users.activeHint", "Inactive users cannot log in")}</p></div>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            ) : null}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
              <Button type="submit" loading={busy}>{editing ? t("common.saveChanges", "Save Changes") : t("common.create", "Create")}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
