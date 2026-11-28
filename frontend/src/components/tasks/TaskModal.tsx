"use client";

import { useEffect, useState, type FormEvent } from "react";

import { api } from "@/lib/api";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "@/lib/constants";
import { useToast } from "@/lib/toast";
import type {
  AssignableUser,
  Client,
  Task,
  TaskPriority,
  TaskStatus,
} from "@/lib/types";
import { getErrorMessage, getFieldErrors } from "@/lib/utils";
import { ErrorAlert, InfoAlert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { SelectInput, TextArea, TextInput } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";

interface TaskForm {
  title: string;
  description: string;
  client: string;
  assigned_to: string;
  priority: TaskPriority;
  due_date: string;
  status: TaskStatus;
}

const EMPTY_FORM: TaskForm = {
  title: "",
  description: "",
  client: "",
  assigned_to: "",
  priority: "medium",
  due_date: "",
  status: "new",
};

export function TaskModal({
  open,
  task,
  clients,
  assignees,
  onClose,
  onSaved,
}: {
  open: boolean;
  task: Task | null;
  clients: Client[];
  assignees: AssignableUser[];
  onClose: () => void;
  onSaved: (task: Task) => void;
}) {
  const toast = useToast();
  const [form, setForm] = useState<TaskForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      task
        ? {
            title: task.title,
            description: task.description,
            client: task.client,
            assigned_to: task.assigned_to ?? "",
            priority: task.priority,
            due_date: task.due_date ?? "",
            status: task.status,
          }
        : EMPTY_FORM,
    );
    setErrors({});
    setGeneralError("");
  }, [open, task]);

  const update = <K extends keyof TaskForm>(field: K, value: TaskForm[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.title.trim()) nextErrors.title = "Topshiriq sarlavhasini kiriting.";
    if (!form.client) nextErrors.client = "Mijozni tanlang.";
    setErrors(nextErrors);
    setGeneralError("");
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        client: form.client,
        assigned_to: form.assigned_to || null,
        priority: form.priority,
        due_date: form.due_date || null,
        ...(task ? { status: form.status } : {}),
      };
      const saved = task
        ? await api.patch<Task>(`/tasks/${task.id}/`, payload)
        : await api.post<Task>("/tasks/", payload);
      toast.success(task ? "Topshiriq yangilandi." : "Yangi topshiriq yaratildi.");
      onSaved(saved);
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
      title={task ? "Topshiriqni tahrirlash" : "Yangi topshiriq"}
      description={
        task
          ? "Vazifa tafsilotlari, muddati va mas'ul xodimini yangilang."
          : "Vazifani yaratib, mas'ul xodim va muddatni belgilang."
      }
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Bekor qilish
          </Button>
          <Button type="submit" form="task-form" loading={submitting}>
            {task ? "Saqlash" : "Topshiriq yaratish"}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {generalError && <ErrorAlert message={generalError} />}

        {clients.length === 0 && (
          <InfoAlert message="Topshiriq yaratish uchun avval kamida bitta mijoz qo'shishingiz kerak. Mijozlar bo'limiga o'ting." />
        )}

        <TextInput
          label="Sarlavha"
          placeholder="Masalan: Korporativ sayt dizaynini yangilash"
          value={form.title}
          onChange={(event) => update("title", event.target.value)}
          error={errors.title}
          requiredMark
          autoFocus
        />

        <TextArea
          label="Tavsif"
          placeholder="Vazifa tafsilotlari, kutilayotgan natija..."
          value={form.description}
          onChange={(event) => update("description", event.target.value)}
          error={errors.description}
          rows={3}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <SelectInput
            label="Mijoz"
            value={form.client}
            onChange={(event) => update("client", event.target.value)}
            error={errors.client}
            requiredMark
          >
            <option value="">Mijozni tanlang</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.full_name}
                {client.company_name ? ` — ${client.company_name}` : ""}
              </option>
            ))}
          </SelectInput>

          <SelectInput
            label="Mas'ul xodim"
            value={form.assigned_to}
            onChange={(event) => update("assigned_to", event.target.value)}
            error={errors.assigned_to}
          >
            <option value="">Biriktirilmagan</option>
            {assignees.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.full_name}
              </option>
            ))}
          </SelectInput>

          <SelectInput
            label="Muhimlik"
            value={form.priority}
            onChange={(event) =>
              update("priority", event.target.value as TaskPriority)
            }
            error={errors.priority}
          >
            {PRIORITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectInput>

          <TextInput
            label="Muddat"
            type="date"
            value={form.due_date}
            onChange={(event) => update("due_date", event.target.value)}
            error={errors.due_date}
          />

          {task && (
            <SelectInput
              label="Holat"
              value={form.status}
              onChange={(event) =>
                update("status", event.target.value as TaskStatus)
              }
              error={errors.status}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </SelectInput>
          )}
        </div>
      </form>
    </Modal>
  );
}
