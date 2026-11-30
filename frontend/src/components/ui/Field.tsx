"use client";

import {
  forwardRef,
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { ChevronDown, Eye, EyeOff, Search } from "lucide-react";

import { cn } from "@/lib/utils";

interface FieldExtras {
  label?: string;
  error?: string;
  hint?: string;
  wrapperClassName?: string;
  requiredMark?: boolean;
}

function FieldFrame({
  label,
  error,
  hint,
  htmlFor,
  requiredMark,
  children,
  wrapperClassName,
}: FieldExtras & {
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className={wrapperClassName}>
      {label && (
        <label htmlFor={htmlFor} className="label">
          {label}
          {requiredMark && <span className="ml-0.5 text-rose-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export type TextInputProps = InputHTMLAttributes<HTMLInputElement> & FieldExtras;

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(
  function TextInput(
    { label, error, hint, wrapperClassName, requiredMark, className, id, ...props },
    ref,
  ) {
    const generatedId = useId();
    const inputId = id || generatedId;
    return (
      <FieldFrame
        label={label}
        error={error}
        hint={hint}
        htmlFor={inputId}
        requiredMark={requiredMark}
        wrapperClassName={wrapperClassName}
      >
        <input
          ref={ref}
          id={inputId}
          className={cn("input", error && "input-error", className)}
          aria-invalid={Boolean(error)}
          {...props}
        />
      </FieldFrame>
    );
  },
);

export type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & FieldExtras;

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  function TextArea(
    { label, error, hint, wrapperClassName, requiredMark, className, id, ...props },
    ref,
  ) {
    const generatedId = useId();
    const inputId = id || generatedId;
    return (
      <FieldFrame
        label={label}
        error={error}
        hint={hint}
        htmlFor={inputId}
        requiredMark={requiredMark}
        wrapperClassName={wrapperClassName}
      >
        <textarea
          ref={ref}
          id={inputId}
          className={cn("input min-h-[96px] resize-y", error && "input-error", className)}
          aria-invalid={Boolean(error)}
          {...props}
        />
      </FieldFrame>
    );
  },
);

export type SelectInputProps = SelectHTMLAttributes<HTMLSelectElement> & FieldExtras;

export const SelectInput = forwardRef<HTMLSelectElement, SelectInputProps>(
  function SelectInput(
    { label, error, hint, wrapperClassName, requiredMark, className, id, children, ...props },
    ref,
  ) {
    const generatedId = useId();
    const inputId = id || generatedId;
    return (
      <FieldFrame
        label={label}
        error={error}
        hint={hint}
        htmlFor={inputId}
        requiredMark={requiredMark}
        wrapperClassName={wrapperClassName}
      >
        <div className="relative">
          <select
            ref={ref}
            id={inputId}
            className={cn("input appearance-none pr-9", error && "input-error", className)}
            aria-invalid={Boolean(error)}
            {...props}
          >
            {children}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>
      </FieldFrame>
    );
  },
);

export type PasswordInputProps = Omit<TextInputProps, "type">;

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput(
    { label, error, hint, wrapperClassName, requiredMark, className, id, ...props },
    ref,
  ) {
    const generatedId = useId();
    const inputId = id || generatedId;
    const [visible, setVisible] = useState(false);
    return (
      <FieldFrame
        label={label}
        error={error}
        hint={hint}
        htmlFor={inputId}
        requiredMark={requiredMark}
        wrapperClassName={wrapperClassName}
      >
        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            type={visible ? "text" : "password"}
            className={cn("input pr-11", error && "input-error", className)}
            aria-invalid={Boolean(error)}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((current) => !current)}
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-slate-400 transition hover:text-slate-600"
            aria-label={visible ? "Parolni yashirish" : "Parolni ko'rsatish"}
            tabIndex={-1}
          >
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </FieldFrame>
    );
  },
);

export const SearchInput = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className"> & {
    wrapperClassName?: string;
    className?: string;
  }
>(({ wrapperClassName, className, ...props }, ref) => (
  <div className={cn("relative w-full", wrapperClassName)}>
    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
    <input
      ref={ref}
      type="search"
      {...props}
      className={cn("input pl-10", className)}
    />
  </div>
));

SearchInput.displayName = "SearchInput";
