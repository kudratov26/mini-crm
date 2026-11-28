"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Info } from "lucide-react";

import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { getErrorMessage, isValidEmail } from "@/lib/utils";
import { AuthShell } from "@/components/layout/AuthShell";
import { ErrorAlert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { PasswordInput, TextInput } from "@/components/ui/Field";
import { PageLoader } from "@/components/ui/Loader";

interface RegisterForm {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  password: string;
  password_confirm: string;
}

const INITIAL_FORM: RegisterForm = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  password: "",
  password_confirm: "",
};

export default function RegisterPage() {
  const router = useRouter();
  const { user, loading, register } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState<RegisterForm>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/dashboard");
    }
  }, [loading, user, router]);

  if (loading || user) {
    return <PageLoader label="Tizim tekshirilmoqda..." />;
  }

  const update = (field: keyof RegisterForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.first_name.trim()) nextErrors.first_name = "Ismingizni kiriting.";
    if (!form.last_name.trim()) nextErrors.last_name = "Familiyangizni kiriting.";
    if (!form.email.trim()) nextErrors.email = "Email manzilini kiriting.";
    else if (!isValidEmail(form.email)) nextErrors.email = "Email manzili noto'g'ri.";
    if (form.phone && form.phone.trim().length < 7) {
      nextErrors.phone = "Telefon raqamini to'liq kiriting.";
    }
    if (!form.password) nextErrors.password = "Parolni kiriting.";
    else if (form.password.length < 8) {
      nextErrors.password = "Parol kamida 8 belgidan iborat bo'lishi kerak.";
    }
    if (!form.password_confirm) {
      nextErrors.password_confirm = "Parolni tasdiqlang.";
    } else if (form.password !== form.password_confirm) {
      nextErrors.password_confirm = "Parollar mos kelmadi.";
    }

    setErrors(nextErrors);
    setGeneralError("");
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await register({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        password_confirm: form.password_confirm,
      });
      toast.success("Ro'yxatdan o'tdingiz. Xush kelibsiz!");
      router.replace("/dashboard");
    } catch (error) {
      setGeneralError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Hisob yaratish"
      subtitle="Jamoaga qo'shiling — ro'yxatdan o'tgach sizga xodim roli beriladi."
      footer={
        <span className="text-slate-500">
          Hisobingiz bormi?{" "}
          <Link
            href="/login"
            className="font-semibold text-indigo-600 transition hover:text-indigo-700"
          >
            Kirish
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {generalError && <ErrorAlert message={generalError} />}

        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="Ism"
            placeholder="Shoxrux"
            autoComplete="given-name"
            value={form.first_name}
            onChange={(event) => update("first_name", event.target.value)}
            error={errors.first_name}
            requiredMark
          />
          <TextInput
            label="Familiya"
            placeholder="Udaynazarov"
            autoComplete="family-name"
            value={form.last_name}
            onChange={(event) => update("last_name", event.target.value)}
            error={errors.last_name}
            requiredMark
          />
        </div>

        <TextInput
          label="Email"
          type="email"
          placeholder="ism@kompaniya.uz"
          autoComplete="email"
          value={form.email}
          onChange={(event) => update("email", event.target.value)}
          error={errors.email}
          requiredMark
        />

        <TextInput
          label="Telefon"
          type="tel"
          placeholder="+998 90 123 45 67"
          autoComplete="tel"
          value={form.phone}
          onChange={(event) => update("phone", event.target.value)}
          error={errors.phone}
          hint="Ixtiyoriy"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordInput
            label="Parol"
            placeholder="Kamida 8 belgi"
            autoComplete="new-password"
            value={form.password}
            onChange={(event) => update("password", event.target.value)}
            error={errors.password}
            requiredMark
          />
          <PasswordInput
            label="Parolni tasdiqlang"
            placeholder="Qayta kiriting"
            autoComplete="new-password"
            value={form.password_confirm}
            onChange={(event) => update("password_confirm", event.target.value)}
            error={errors.password_confirm}
            requiredMark
          />
        </div>

        <div className="flex items-start gap-2.5 rounded-xl bg-indigo-50/70 px-3.5 py-3 text-xs leading-5 text-indigo-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Ro&apos;yxatdan o&apos;tgach <strong>employee</strong> roli beriladi.
            Rolni faqat administrator o&apos;zgartira oladi.
          </p>
        </div>

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          Ro&apos;yxatdan o&apos;tish
          {!submitting && <ArrowRight className="h-4 w-4" />}
        </Button>
      </form>
    </AuthShell>
  );
}
