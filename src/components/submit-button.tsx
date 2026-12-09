"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

export function SubmitButton({ children, pendingLabel = "Saving…", className = "button", name, value, disabled = false }: { children: ReactNode; pendingLabel?: string; className?: string; name?: string; value?: string; disabled?: boolean }) {
  const { pending, data } = useFormStatus();
  const submitting = pending && (!name || data?.get(name) === value);
  return <button type="submit" className={className} name={name} value={value} disabled={pending || disabled} aria-busy={submitting}>{submitting ? pendingLabel : children}</button>;
}
