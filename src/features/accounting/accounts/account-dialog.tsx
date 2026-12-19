/** New or edit account: code, both names, and the kind (subtype); the type follows the subtype. */
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { createAccount, updateAccount } from "@/data/api/generated/api";
import type { Account } from "@/data/api/generated/models";
import { useOrgId } from "@/hooks/use-org-id";
import { ACCOUNT_TYPES, SUBTYPES_BY_TYPE, accErrorMessage, invalidateAccounting, typeOfSubtype } from "./lib";

const CODE_RE = /^[0-9A-Za-z.-]{1,16}$/;

export function AccountDialog({ open, onOpenChange, account }: { open: boolean; onOpenChange: (o: boolean) => void; account?: Account | null }) {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const [code, setCode] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [subtype, setSubtype] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCode(account?.code ?? "");
    setNameEn(account?.name_en ?? "");
    setNameAr(account?.name_ar ?? "");
    setSubtype(account?.subtype ?? "");
  }, [open, account]);

  const valid = CODE_RE.test(code.trim()) && nameEn.trim() !== "" && nameAr.trim() !== "" && subtype !== "";
  const type = typeOfSubtype(subtype);

  const save = async () => {
    if (!valid) return;
    setBusy(true);
    try {
      if (account) {
        await updateAccount(account.id, {
          code: code.trim(),
          name_en: nameEn.trim(),
          name_ar: nameAr.trim(),
          // A used account keeps its kind (the server refuses the change); leave it out.
          ...(account.used ? {} : { subtype: subtype as never }),
        });
      } else {
        await createAccount(orgId, { code: code.trim(), name_en: nameEn.trim(), name_ar: nameAr.trim(), subtype: subtype as never });
      }
      await invalidateAccounting();
      toast.success(t("accounting.toast.saved", "Saved."));
      onOpenChange(false);
    } catch (e) {
      toast.error(accErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{account ? t("accounting.accounts.editTitle", "Edit account") : t("accounting.accounts.newTitle", "New account")}</DialogTitle>
          <DialogDescription>{t("accounting.accounts.dialogDesc", "The kind decides where the account appears in the statements.")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="acc-code">{t("accounting.common.code", "Code")}</Label>
            <Input id="acc-code" className="w-40 tabular" dir="ltr" value={code} maxLength={16} aria-invalid={code !== "" && !CODE_RE.test(code.trim()) ? true : undefined} onChange={(e) => setCode(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="acc-name-en">{t("accounting.accounts.nameEn", "Name (English)")}</Label>
              <Input id="acc-name-en" dir="ltr" value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="acc-name-ar">{t("accounting.accounts.nameAr", "Name (Arabic)")}</Label>
              <Input id="acc-name-ar" dir="rtl" value={nameAr} onChange={(e) => setNameAr(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>{t("accounting.accounts.subtype", "Kind")}</Label>
            <Select value={subtype} onValueChange={setSubtype} disabled={!!account?.used}>
              <SelectTrigger aria-label={t("accounting.accounts.subtype", "Kind")}><SelectValue placeholder={t("accounting.accounts.pickSubtype", "Pick a kind")} /></SelectTrigger>
              <SelectContent>
                {ACCOUNT_TYPES.map((ty) => (
                  <SelectGroup key={ty}>
                    <SelectLabel>{t(`accounting.accountTypes.${ty}`, ty)}</SelectLabel>
                    {SUBTYPES_BY_TYPE[ty].map((s) => <SelectItem key={s} value={s}>{t(`accounting.subtypes.${s}`, s)}</SelectItem>)}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
            {type ? <p className="text-xs text-muted-foreground">{t("accounting.accounts.typeFollows", "It will sit under {{type}}.", { type: t(`accounting.accountTypes.${type}`, type) })}</p> : null}
            {account?.used ? <p className="text-xs text-muted-foreground">{t("accounting.accounts.kindLocked", "This account has entries, so its kind cannot change.")}</p> : null}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!valid} onClick={() => void save()}>{t("common.save", "Save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
