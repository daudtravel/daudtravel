"use client";

import { useEffect, useMemo, useRef } from "react";
import { useTranslations } from "next-intl";
import { ImagePlus, Loader2, X } from "lucide-react";
import Thumb from "@/src/components/admin/common/Thumb";
import { imageUrl } from "@/src/utlis/admin/media";

/** Photos on file, then the ones chosen but not uploaded yet. */
export default function VehiclePhotosField({
  photos,
  pending,
  onAdd,
  onRemove,
  onRemovePending,
  uploading,
  disabled,
}: {
  photos: string[];
  pending: File[];
  onAdd: (files: File[]) => void;
  onRemove: (url: string) => void;
  onRemovePending: (index: number) => void;
  uploading: boolean;
  disabled: boolean;
}) {
  const t = useTranslations("admin");
  const input = useRef<HTMLInputElement>(null);

  const previews = useMemo(
    () => pending.map((file) => URL.createObjectURL(file)),
    [pending]
  );
  useEffect(
    () => () => previews.forEach((url) => URL.revokeObjectURL(url)),
    [previews]
  );

  const removeButton = (onClick: () => void) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={t("common.delete")}
      className="absolute end-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow transition-colors hover:text-red-600 disabled:opacity-50"
    >
      <X className="h-4 w-4" />
    </button>
  );

  return (
    <div>
      <p className="mb-1 text-sm font-semibold text-gray-700">
        {t("vehicles.photos")}
      </p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {photos.map((url) => (
          <div key={url} className="relative">
            <a
              href={imageUrl(url)}
              target="_blank"
              rel="noopener noreferrer"
              className="block"
            >
              <Thumb
                src={url}
                alt={t("vehicles.photos")}
                className="aspect-[4/3] w-full"
                sizes="160px"
              />
            </a>
            {removeButton(() => onRemove(url))}
          </div>
        ))}
        {previews.map((url, index) => (
          <div key={url} className="relative">
            {/* A file on this device: next/image has nothing to optimise */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={t("vehicles.photos")}
              className="aspect-[4/3] w-full rounded-lg object-cover"
            />
            {removeButton(() => onRemovePending(index))}
          </div>
        ))}
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={disabled}
          className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-gray-200 text-gray-400 transition-colors hover:border-brand-green hover:text-brand-green disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <ImagePlus className="h-5 w-5" />
          )}
          <span className="text-xs font-semibold">{t("drivers.upload")}</span>
        </button>
      </div>
      <p className="mt-1 text-xs text-gray-500">{t("vehicles.photosHint")}</p>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (files.length) onAdd(files);
        }}
      />
    </div>
  );
}
