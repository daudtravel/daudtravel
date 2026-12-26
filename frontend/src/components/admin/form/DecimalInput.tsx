"use client";

import { useState } from "react";
import { Input, type InputProps } from "@/src/components/ui/input";
import { decimalText, parseDecimal } from "@/src/utlis/admin/decimal";

/**
 * Money or percentage box over a numeric value. It keeps the text as typed,
 * because turning "12." into 12 on every keystroke made 12.5 come out as 125.
 */
export default function DecimalInput({
  value,
  onChange,
  onBlur,
  onFocus,
  ...props
}: Omit<InputProps, "value" | "onChange" | "type" | "inputMode"> & {
  value: number | null | undefined;
  onChange: (value: number | null) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <Input
      {...props}
      inputMode="decimal"
      value={decimalText(draft, value)}
      onChange={(e) => {
        const parsed = parseDecimal(e.target.value);
        if (parsed === undefined) return;
        setDraft(e.target.value);
        onChange(parsed);
      }}
      onFocus={(e) => {
        // A 0 makes room for the new amount and is back on blur
        if (value === 0) setDraft("");
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setDraft(null);
        onBlur?.(e);
      }}
    />
  );
}
