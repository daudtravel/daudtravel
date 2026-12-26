"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Copy, ExternalLink, Info } from "lucide-react";
import { Button } from "@/src/components/ui/button";

/**
 * Only for iPhones and iPads that opened the panel from a Home Screen icon.
 * There the site runs as a web app, where window.print() does nothing. iOS
 * opens links that start with x-safari- in Safari, which can print.
 */
export default function HomeScreenPrintHint() {
  const t = useTranslations("admin.print");
  const [show, setShow] = useState(false);

  const openInSafari = () => {
    window.location.href = `x-safari-${window.location.href}`;
  };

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
    <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 print:hidden">
      <div className="flex items-start gap-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{t("homeScreenTitle")}</p>
          <p className="mt-0.5">{t("homeScreenText")}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={openInSafari}>
          <ExternalLink />
          {t("openInSafari")}
        </Button>
        <Button variant="outline" size="sm" onClick={() => void copyLink()}>
          <Copy />
          {t("copyLink")}
        </Button>
      </div>
    </div>
  );
}
