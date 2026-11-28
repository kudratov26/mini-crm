"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Plus,
  RefreshCw,
  UsersRound,
} from "lucide-react";

import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PRIORITY_META, STATUS_META } from "@/lib/constants";
import type { DashboardSummary, DashboardTasks } from "@/lib/types";
import { formatDate, formatLongDate, getErrorMessage, greeting } from "@/lib/utils";
import { DonutChart } from "@/components/charts/DonutChart";
import { SimpleBars } from "@/components/charts/SimpleBars";
import { WeeklyChart } from "@/components/charts/WeeklyChart";
import { Avatar } from "@/components/ui/Avatar";
import { ErrorAlert } from "@/components/ui/Alert";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Loader";
import { StatCard } from "@/components/ui/StatCard";

export default function DashboardPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [charts, setCharts] = useState<DashboardTasks | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [summaryData, chartData] = await Promise.all([
        api.get<DashboardSummary>("/dashboard/summary/"),
        api.get<DashboardTasks>("/dashboard/tasks/"),
      ]);
      setSummary(summaryData);
      setCharts(chartData);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!user) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Umumiy ko'rinish"
        title={`${greeting()}, ${user.first_name}!`}
        subtitle={`Bugun ${formatLongDate()}. ${
          user.role === "employee"
            ? "Sizga biriktirilgan topshiriqlar holati bilan tanishing."
            : "Jamoangiz, mijozlaringiz va topshiriqlaringiz bo'yicha umumiy manzara."
        }`}
        actions={
          <>
            {summary?.users && (
              <span className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-500 shadow-sm md:inline-flex">
                <UsersRound className="h-4 w-4 text-slate-400" />
                {summary.users.active} faol foydalanuvchi
              </span>
            )}
            {user.role === "employee" ? (
              <Button variant="secondary" onClick={() => router.push("/tasks")}>
                <ClipboardList className="h-4 w-4" />
                Mening topshiriqlarim
              </Button>
            ) : (
              <Button onClick={() => router.push("/tasks?new=1")}>
                <Plus className="h-4 w-4" />
                Yangi topshiriq
              </Button>
            )}
          </>
        }
      />

      {error && (
        <div className="card p-5">
          <ErrorAlert message={error} />
          <Button
            variant="secondary"
            size="sm"
            className="mt-3"
            onClick={load}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            Qayta urinish
          </Button>
        </div>
      )}

      {loading && !summary && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="card p-5">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="mt-3 h-8 w-16" />
                <Skeleton className="mt-3 h-3 w-32" />
              </div>
            ))}
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="card h-72 p-6">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="mt-8 h-40 w-full" />
              </div>
            ))}
          </div>
        </>
      )}

      {summary && charts && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Mijozlar"
              value={summary.clients.total}
              hint={`${summary.clients.new_this_month} ta bu oy qo'shildi`}
              icon={Building2}
              tone="indigo"
            />
            <StatCard
              label="Jami topshiriqlar"
              value={summary.tasks.total}
              hint={`${summary.tasks.new} yangi · ${summary.tasks.in_progress} jarayonda`}
              icon={ClipboardList}
              tone="sky"
            />
            <StatCard
              label="Yakunlangan"
              value={summary.tasks.completed}
              hint={`${summary.tasks.completion_rate}% yakunlanish darajasi`}
              icon={CheckCircle2}
              tone="emerald"
            />
            <StatCard
              label="Muddati o'tgan"
              value={summary.tasks.overdue}
              hint={
                summary.tasks.overdue > 0
                  ? "E'tibor talab qiladi"
                  : "Hammasi nazoratda"
              }
              icon={AlertTriangle}
              tone="rose"
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
            <section className="card p-5 sm:p-6">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Topshiriqlar holati
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Barcha topshiriqlar taqsimoti
                  </p>
                </div>
                <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-500">
                  {summary.tasks.total} ta
                </span>
              </div>
              <DonutChart
                centerLabel="Jami"
                data={charts.by_status.map((row) => ({
                  label: STATUS_META[row.status].label,
                  value: row.count,
                  color: STATUS_META[row.status].hex,
                }))}
              />
            </section>

            <section className="card p-5 sm:p-6">
              <div className="mb-5">
                <h2 className="text-sm font-semibold text-slate-900">
                  Muhimlik taqsimoti
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Vazifalarning ustuvorlik darajasi
                </p>
              </div>
              <SimpleBars
                data={charts.by_priority.map((row) => ({
                  label: PRIORITY_META[row.priority].label,
                  value: row.count,
                  color: PRIORITY_META[row.priority].hex,
                }))}
              />
            </section>

            <section className="card p-5 sm:p-6 lg:col-span-2 xl:col-span-1">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    So&apos;nggi 7 kun
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Yaratilgan va yakunlangan topshiriqlar
                  </p>
                </div>
                <Clock3 className="h-4 w-4 text-slate-400" />
              </div>
              <WeeklyChart data={charts.weekly} />
            </section>
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <section className="card overflow-hidden xl:col-span-2">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    So&apos;nggi topshiriqlar
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Eng oxirgi qo&apos;shilgan vazifalar
                  </p>
                </div>
                <Link
                  href="/tasks"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 transition hover:text-indigo-700"
                >
                  Barchasi <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {summary.recent_tasks.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="Hozircha topshiriqlar yo'q"
                  description="Birinchi topshiriqni yaratib, jamoa ishini boshlang."
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {summary.recent_tasks.map((task) => (
                    <Link
                      key={task.id}
                      href={`/tasks?task=${task.id}`}
                      className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50 sm:px-6"
                    >
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${STATUS_META[task.status].dot}`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {task.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {task.client_name}
                          {task.client_company ? ` · ${task.client_company}` : ""}
                        </p>
                      </div>
                      <div className="hidden sm:block">
                        <StatusBadge status={task.status} />
                      </div>
                      <div className="hidden w-24 text-right text-xs text-slate-500 md:block">
                        {formatDate(task.due_date)}
                      </div>
                      <Avatar name={task.assigned_to_name} size="xs" />
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50">
                    <AlertTriangle className="h-4 w-4 text-rose-600" />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Muddati o&apos;tgan
                    </h2>
                    <p className="text-xs text-slate-500">Tezkor e&apos;tibor bering</p>
                  </div>
                </div>
                <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600">
                  {summary.tasks.overdue}
                </span>
              </div>
              {summary.overdue_tasks.length === 0 ? (
                <EmptyState
                  icon={CheckCircle2}
                  title="Muddati o'tgan topshiriq yo'q"
                  description="Barcha vazifalar reja bo'yicha ketmoqda."
                  className="py-10"
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {summary.overdue_tasks.map((task) => (
                    <Link
                      key={task.id}
                      href={`/tasks?task=${task.id}`}
                      className="block px-5 py-3.5 transition hover:bg-rose-50/40"
                    >
                      <p className="line-clamp-2 text-sm font-medium text-slate-900">
                        {task.title}
                      </p>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p className="truncate text-xs text-slate-500">
                          {task.client_name}
                        </p>
                        <p className="shrink-0 text-xs font-semibold text-rose-600">
                          {formatDate(task.due_date)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
