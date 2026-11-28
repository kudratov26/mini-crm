"use client";

import { useEffect, useState, type FormEvent } from "react";

import { api } from "@/lib/api";
import { useToast } from "@/lib/toast";
import type { Client } from "@/lib/types";
import {
  getErrorMessage,
  getFieldErrors,
  isValidEmail,
} from "@/lib/utils";
import { ErrorAlert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { TextArea, TextInput } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";

interface ClientForm {
  full_name: string;
  company_name: string;
  phone: string;
  email: string;
  address: string;
  description: string;
}

const EMPTY_FORM: ClientForm = {
  full_name: "",
  company_name: "",
  phone: "",
  email: "",
  address: "",
  description: "",
};

export function ClientModal({
  open,
  client,
  onClose,
  onSaved,
}: {
  open: boolean;
  client: Client | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [form, setForm] = useState<ClientForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      client
        ? {
            full_name: client.full_name,
            company_name: client.company_name,
            phone: client.phone,
            email: client.email,
            address: client.address,
            description: client.description,
          }
        : EMPTY_FORM,
    );
    setErrors({});
    setGeneralError("");
  }, [open, client]);

  const update = (field: keyof ClientForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.full_name.trim()) nextErrors.full_name = "Mijoz ismini kiriting.";
    if (form.email && !isValidEmail(form.email)) {
      nextErrors.email = "Email manzili noto'g'ri.";
    }
    if (form.phone && form.phone.trim().length < 7) {
      nextErrors.phone = "Telefon raqamini to'liq kiriting.";
    }
    setErrors(nextErrors);
    setGeneralError("");
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const payload = {
        full_name: form.full_name.trim(),
        company_name: form.company_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        description: form.description.trim(),
      };
      if (client) {
        await api.patch<Client>(`/clients/${client.id}/`, payload);
        toast.success("Mijoz ma'lumotlari yangilandi.");
      } else {
        await api.post<Client>("/clients/", payload);
        toast.success("Yangi mijoz qo'shildi.");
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
      title={client ? "Mijozni tahrirlash" : "Yangi mijoz"}
      description={
        client
          ? "Mijoz ma'lumotlarini yangilang."
          : "Mijoz kartochkasini yaratib, topshiriqlar uchun asos tayyorlang."
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Bekor qilish
          </Button>
          <Button type="submit" form="client-form" loading={submitting}>
            {client ? "Saqlash" : "Mijoz qo'shish"}
          </Button>
        </>
      }
    >
      <form id="client-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {generalError && <ErrorAlert message={generalError} />}

        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="To'liq ism"
            placeholder="Otabek Sultonov"
            value={form.full_name}
            onChange={(event) => update("full_name", event.target.value)}
            error={errors.full_name}
            requiredMark
            autoFocus
          />
          <TextInput
            label="Kompaniya"
            placeholder="Techno Soft MChJ"
            value={form.company_name}
            onChange={(event) => update("company_name", event.target.value)}
            error={errors.company_name}
          />
          <TextInput
            label="Telefon"
            type="tel"
            placeholder="+998 90 123 45 67"
            value={form.phone}
            onChange={(event) => update("phone", event.target.value)}
            error={errors.phone}
          />
          <TextInput
            label="Email"
            type="email"
            placeholder="mijoz@kompaniya.uz"
            value={form.email}
            onChange={(event) => update("email", event.target.value)}
            error={errors.email}
          />
        </div>

        <TextInput
          label="Manzil"
          placeholder="Toshkent, Amir Temur ko'chasi 108"
          value={form.address}
          onChange={(event) => update("address", event.target.value)}
          error={errors.address}
        />

        <TextArea
          label="Qo'shimcha izoh"
          placeholder="Mijoz bilan hamkorlik tafsilotlari..."
          value={form.description}
          onChange={(event) => update("description", event.target.value)}
          error={errors.description}
          rows={4}
        />
      </form>
    </Modal>
  );
}
