"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronDown, LockKeyhole, Mail } from "lucide-react";

import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { getErrorMessage, isValidEmail } from "@/lib/utils";
import { AuthShell } from "@/components/layout/AuthShell";
import { ErrorAlert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { PasswordInput, TextInput } from "@/components/ui/Field";
import { PageLoader } from "@/components/ui/Loader";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@webtexno.uz", password: "Admin123!" },
  { label: "Menejer", email: "manager@webtexno.uz", password: "Manager123!" },
  { label: "Xodim", email: "shoxrux@webtexno.uz", password: "Employee123!" },
];

// Safe local-path check to prevent open redirects. A backslash is treated as
// `/` by WHATWG URL parsers, so `/\evil.com` would otherwise escape origin.
function isSafeNext(raw: string | null | undefined): raw is string {
  if (!raw || typeof raw !== "string") return false;
  if (!raw.startsWith("/")) return false;
  if (raw.startsWith("//") || raw.startsWith("/\\")) return false;
  if (raw.includes("\\")) return false;
  if (/%5c/i.test(raw)) return false;
  if (
    raw === "/login" ||
    raw.startsWith("/login?") ||
    raw.startsWith("/login#") ||
    raw.startsWith("/login/")
  ) {
    return false;
  }
  try {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "http://localhost";
    return new URL(raw, origin).origin === origin;
  } catch {
    return false;
  }
}

function readNextPath(): string {
  if (typeof window === "undefined") return "/dashboard";
  const raw = new URLSearchParams(window.location.search).get("next");
  return isSafeNext(raw) ? raw : "/dashboard";
}

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, login } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace(readNextPath());
    }
  }, [loading, user, router]);

  if (loading || user) {
    return <PageLoader label="Tizimga kirish tekshirilmoqda..." />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!email.trim()) nextErrors.email = "Email manzilini kiriting.";
    else if (!isValidEmail(email)) nextErrors.email = "Email manzili noto'g'ri.";
    if (!password) nextErrors.password = "Parolni kiriting.";
    setErrors(nextErrors);
    setGeneralError("");
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      toast.success("Tizimga muvaffaqiyatli kirdingiz.");
      router.replace(readNextPath());
    } catch (error) {
      setGeneralError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Xush kelibsiz"
      subtitle="Hisobingizga kirib mijozlar va topshiriqlar bilan ishlashni davom ettiring."
      footer={
        <span className="text-slate-500">
          Hisobingiz yo&apos;qmi?{" "}
          <Link
            href="/register"
            className="font-semibold text-indigo-600 transition hover:text-indigo-700"
          >
            Ro&apos;yxatdan o&apos;tish
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {generalError && <ErrorAlert message={generalError} />}

        <div className="relative">
          <TextInput
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="ism@kompaniya.uz"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={errors.email}
            requiredMark
            className="pl-10"
          />
          <Mail className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-slate-400" />
        </div>

        <div className="relative">
          <PasswordInput
            label="Parol"
            autoComplete="current-password"
            placeholder="Parolingizni kiriting"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={errors.password}
            requiredMark
            className="pl-10"
          />
          <LockKeyhole className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-slate-400" />
        </div>

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          Kirish
          {!submitting && <ArrowRight className="h-4 w-4" />}
        </Button>
      </form>

      <details className="group mt-8 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 [&::-webkit-details-marker]:hidden">
          Demo hisoblar
          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-3 space-y-1.5">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => {
                setEmail(account.email);
                setPassword(account.password);
                setErrors({});
                setGeneralError("");
              }}
              className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left transition hover:bg-white"
            >
              <span className="text-xs font-medium text-slate-700">{account.label}</span>
              <span className="truncate font-mono text-[11px] text-slate-500">
                {account.email} · {account.password}
              </span>
            </button>
          ))}
        </div>
      </details>
    </AuthShell>
  );
}
