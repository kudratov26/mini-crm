import { AlertCircle, Info } from "lucide-react";

import { cn } from "@/lib/utils";

export function ErrorAlert({
  message,
  className,
}: {
  message: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700",
        className,
      )}
      role="alert"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="leading-5">{message}</p>
    </div>
  );
}

export function InfoAlert({
  message,
  className,
}: {
  message: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-3 text-sm text-sky-800",
        className,
      )}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="leading-5">{message}</p>
    </div>
  );
}
