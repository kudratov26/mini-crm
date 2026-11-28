import type { Role, TaskPriority, TaskStatus } from "./types";

export interface StatusMeta {
  label: string;
  badge: string;
  dot: string;
  column: string;
  hex: string;
}

export const STATUS_OPTIONS: Array<{ value: TaskStatus; label: string }> = [
  { value: "new", label: "Yangi" },
  { value: "in_progress", label: "Jarayonda" },
  { value: "completed", label: "Yakunlangan" },
  { value: "cancelled", label: "Bekor qilingan" },
];

export const STATUS_META: Record<TaskStatus, StatusMeta> = {
  new: {
    label: "Yangi",
    badge: "bg-sky-50 text-sky-700 ring-sky-200",
    dot: "bg-sky-500",
    column: "bg-sky-500",
    hex: "#0ea5e9",
  },
  in_progress: {
    label: "Jarayonda",
    badge: "bg-amber-50 text-amber-700 ring-amber-200",
    dot: "bg-amber-500",
    column: "bg-amber-500",
    hex: "#f59e0b",
  },
  completed: {
    label: "Yakunlangan",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
    column: "bg-emerald-500",
    hex: "#10b981",
  },
  cancelled: {
    label: "Bekor qilingan",
    badge: "bg-slate-100 text-slate-600 ring-slate-200",
    dot: "bg-slate-400",
    column: "bg-slate-400",
    hex: "#94a3b8",
  },
};

export interface PriorityMeta {
  label: string;
  badge: string;
  dot: string;
  hex: string;
}

export const PRIORITY_OPTIONS: Array<{ value: TaskPriority; label: string }> = [
  { value: "low", label: "Past" },
  { value: "medium", label: "O'rta" },
  { value: "high", label: "Yuqori" },
  { value: "urgent", label: "Shoshilinch" },
];

export const PRIORITY_META: Record<TaskPriority, PriorityMeta> = {
  low: {
    label: "Past",
    badge: "bg-slate-100 text-slate-600 ring-slate-200",
    dot: "bg-slate-400",
    hex: "#94a3b8",
  },
  medium: {
    label: "O'rta",
    badge: "bg-sky-50 text-sky-700 ring-sky-200",
    dot: "bg-sky-500",
    hex: "#0ea5e9",
  },
  high: {
    label: "Yuqori",
    badge: "bg-orange-50 text-orange-700 ring-orange-200",
    dot: "bg-orange-500",
    hex: "#f97316",
  },
  urgent: {
    label: "Shoshilinch",
    badge: "bg-rose-50 text-rose-700 ring-rose-200",
    dot: "bg-rose-500",
    hex: "#f43f5e",
  },
};

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrator",
  manager: "Menejer",
  employee: "Xodim",
};

export const ROLE_BADGES: Record<Role, string> = {
  admin: "bg-violet-50 text-violet-700 ring-violet-200",
  manager: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  employee: "bg-sky-50 text-sky-700 ring-sky-200",
};

export const ROLE_OPTIONS: Array<{ value: Role; label: string }> = [
  { value: "admin", label: "Administrator" },
  { value: "manager", label: "Menejer" },
  { value: "employee", label: "Xodim" },
];
