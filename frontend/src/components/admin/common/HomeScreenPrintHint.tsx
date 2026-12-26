"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Copy, Info } from "lucide-react";
import { Button } from "@/src/components/ui/button";

/**
 * Only for iPhones and iPads that opened the panel from a Home Screen icon.
 * There the site runs as a web app, where the print window may not open, and
 * a page has no way to move itself to Safari.
 */
export default function HomeScreenPrintHint() {
  const t = useTranslations("admin.print");
  const [show, setShow] = useState(false);

  useEffect(() => {
    // `navigator.standalone` exists on iOS only
    setShow(
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    );
  }, []);

  if (!show) return null;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t("linkCopied"));
    } catch {
      toast.error(t("copyFailed"));
    }
  };

  return (
    <div className="flex flex-wrap items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 print:hidden">
      <Info className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{t("homeScreenTitle")}</p>
        <p className="mt-0.5">{t("homeScreenText")}</p>
      </div>
      <Button variant="outline" size="sm" onClick={() => void copyLink()}>
        <Copy />
        {t("copyLink")}
      </Button>
    </div>
  );
}
