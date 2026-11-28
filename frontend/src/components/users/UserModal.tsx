"use client";

import { useEffect, useState, type FormEvent } from "react";

import { api } from "@/lib/api";
import { ROLE_OPTIONS } from "@/lib/constants";
import { useToast } from "@/lib/toast";
import type { Role, User } from "@/lib/types";
import {
  getErrorMessage,
  getFieldErrors,
  isValidEmail,
} from "@/lib/utils";
import { ErrorAlert, InfoAlert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { PasswordInput, SelectInput, TextInput } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";

interface UserForm {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  role: Role;
  password: string;
  password_confirm: string;
}

const EMPTY_FORM: UserForm = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  role: "employee",
  password: "",
  password_confirm: "",
};

export function UserModal({
  open,
  user,
  currentUserId,
  onClose,
  onSaved,
}: {
  open: boolean;
  user: User | null;
  currentUserId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [form, setForm] = useState<UserForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isSelf = Boolean(user && user.id === currentUserId);

  useEffect(() => {
    if (!open) return;
    setForm(
      user
        ? {
            first_name: user.first_name,
            last_name: user.last_name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            password: "",
            password_confirm: "",
          }
        : EMPTY_FORM,
    );
    setErrors({});
    setGeneralError("");
  }, [open, user]);

  const update = <K extends keyof UserForm>(field: K, value: UserForm[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.first_name.trim()) nextErrors.first_name = "Ismni kiriting.";
    if (!form.last_name.trim()) nextErrors.last_name = "Familiyani kiriting.";
    if (!form.email.trim()) nextErrors.email = "Email kiriting.";
    else if (!isValidEmail(form.email)) nextErrors.email = "Email noto'g'ri.";
    if (!user && !form.password) nextErrors.password = "Parolni kiriting.";
    if (form.password && form.password.length < 8) {
      nextErrors.password = "Parol kamida 8 belgi bo'lishi kerak.";
    }
    if (form.password !== form.password_confirm) {
      nextErrors.password_confirm = "Parollar mos kelmadi.";
    }
    setErrors(nextErrors);
    setGeneralError("");
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        role: form.role,
      };
      if (form.password) payload.password = form.password;

      if (user) {
        await api.patch<User>(`/users/${user.id}/`, payload);
        toast.success("Foydalanuvchi ma'lumotlari yangilandi.");
      } else {
        await api.post<User>("/users/", payload);
        toast.success("Yangi foydalanuvchi yaratildi.");
      }
      onSaved();
      onClose();
    } catch (error) {
      setGeneralError(getErrorMessage(error));
      setErrors(getFieldErrors(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={user ? "Foydalanuvchini tahrirlash" : "Yangi foydalanuvchi"}
      description={
        user
          ? "Profil, rol yoki parolni yangilang."
          : "Xodim uchun hisob yarating va rol biriktiring."
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Bekor qilish
          </Button>
          <Button type="submit" form="user-form" loading={submitting}>
            {user ? "Saqlash" : "Foydalanuvchi yaratish"}
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {generalError && <ErrorAlert message={generalError} />}

        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="Ism"
            value={form.first_name}
            onChange={(event) => update("first_name", event.target.value)}
            error={errors.first_name}
            requiredMark
            autoFocus
          />
          <TextInput
            label="Familiya"
            value={form.last_name}
            onChange={(event) => update("last_name", event.target.value)}
            error={errors.last_name}
            requiredMark
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="Email"
            type="email"
            value={form.email}
            onChange={(event) => update("email", event.target.value)}
            error={errors.email}
            requiredMark
          />
          <TextInput
            label="Telefon"
            type="tel"
            value={form.phone}
            onChange={(event) => update("phone", event.target.value)}
            error={errors.phone}
          />
        </div>

        <SelectInput
          label="Rol"
          value={form.role}
          onChange={(event) => update("role", event.target.value as Role)}
          error={errors.role}
          disabled={isSelf}
          hint={
            isSelf
              ? "O'z rolingizni o'zgartira olmaysiz."
              : "Admin barcha bo'limlarga, menejer mijozlar va topshiriqlarga, xodim faqat o'z topshiriqlariga kira oladi."
          }
        >
          {ROLE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </SelectInput>

        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordInput
            label={user ? "Yangi parol" : "Parol"}
            value={form.password}
            onChange={(event) => update("password", event.target.value)}
            error={errors.password}
            requiredMark={!user}
            autoComplete="new-password"
            hint={user ? "Bo'sh qoldirsangiz o'zgarmaydi." : "Kamida 8 belgi."}
          />
          <PasswordInput
            label="Parolni tasdiqlang"
            value={form.password_confirm}
            onChange={(event) => update("password_confirm", event.target.value)}
            error={errors.password_confirm}
            requiredMark={!user}
            autoComplete="new-password"
          />
        </div>

        {user && !user.is_active && (
          <InfoAlert message="Bu foydalanuvchi faolsizlantirilgan. Faollashtirish uchun jadvaldagi tegishli tugmadan foydalaning." />
        )}
      </form>
    </Modal>
  );
}
