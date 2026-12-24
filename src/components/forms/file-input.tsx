"use client";

import type { ComponentProps } from "react";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL } from "@/lib/constants";

/**
 * File input that rejects oversized files before submitting: the platform drops
 * larger requests before they ever reach the Server Action's own validation.
 */
export function FileInput(props: Omit<ComponentProps<"input">, "type" | "onChange">) {
  return (
    <input
      {...props}
      type="file"
      onChange={(e) => {
        const file = e.target.files?.[0];
        const tooBig = !!file && file.size > MAX_UPLOAD_BYTES;
        e.target.setCustomValidity(tooBig ? `El archivo supera el tamaño máximo permitido (${MAX_UPLOAD_LABEL}).` : "");
        e.target.reportValidity();
      }}
    />
  );
}
