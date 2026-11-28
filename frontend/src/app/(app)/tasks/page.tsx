"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ClipboardList,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

import { api, buildQuery } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PRIORITY_OPTIONS, STATUS_META, STATUS_OPTIONS } from "@/lib/constants";
import { useDebounce } from "@/lib/hooks";
import { useToast } from "@/lib/toast";
import type {
  AssignableUser,
  Client,
  Paginated,
  Task,
  TaskStatus,
} from "@/lib/types";
import { getErrorMessage } from "@/lib/utils";
import { KanbanBoard } from "@/components/tasks/KanbanBoard";
import { TaskDrawer } from "@/components/tasks/TaskDrawer";
import { TaskModal } from "@/components/tasks/TaskModal";
import { TaskTable } from "@/components/tasks/TaskTable";
import { ErrorAlert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { SelectInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/Loader";

type ViewMode = "table" | "kanban";

export default function TasksPage() {
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();

  const [view, setView] = useState<ViewMode>("table");
  const [data, setData] = useState<Paginated<Task> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [clients, setClients] = useState<Client[]>([]);
  const [assignees, setAssignees] = useState<AssignableUser[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const debouncedSearch = useDebounce(search, 350);
  const pageSize = view === "kanban" ? 100 : 10;

  useEffect(() => {
    if (!user || user.role === "employee") return;
    let active = true;
    Promise.all([
      api.get<Paginated<Client>>("/clients/?page_size=100&ordering=full_name"),
      api.get<AssignableUser[]>("/users/assignable/"),
    ])
      .then(([clientData, employeeData]) => {
        if (!active) return;
        setClients(clientData.results);
        setAssignees(employeeData);
      })
      .catch(() => {
        // The page remains usable even if dropdown options fail to load.
      });
    return () => {
      active = false;
    };
  }, [user]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get<Paginated<Task>>(
        `/tasks/${buildQuery({
          page: view === "kanban" ? 1 : page,
          page_size: pageSize,
          search: debouncedSearch.trim(),
          status: statusFilter,
          priority: priorityFilter,
          assigned_to: assigneeFilter,
          client: clientFilter,
        })}`,
      );
      setData(response);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [
    view,
    page,
    pageSize,
    debouncedSearch,
    statusFilter,
    priorityFilter,
    assigneeFilter,
    clientFilter,
    refreshKey,
  ]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!user) return;
    const params = new URLSearchParams(window.location.search);
    const taskParam = params.get("task");
    if (taskParam) setSelectedId(taskParam);
    if (params.get("new") === "1" && user.role !== "employee") {
      setEditing(null);
      setModalOpen(true);
      params.delete("new");
      const query = params.toString();
      window.history.replaceState({}, "", `/tasks${query ? `?${query}` : ""}`);
    }
    // Run only when the authenticated user becomes available.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!user) return null;

  const refresh = () => setRefreshKey((current) => current + 1);

  const openTask = (task: Task) => {
    setSelectedId(task.id);
    const url = new URL(window.location.href);
    url.searchParams.set("task", task.id);
    window.history.replaceState({}, "", url.toString());
  };

  const closeDrawer = () => {
    setSelectedId(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("task");
    window.history.replaceState({}, "", url.toString());
  };

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (task: Task) => {
    closeDrawer();
    setEditing(task);
    setModalOpen(true);
  };

  const handleSaved = () => {
    setPage(1);
    refresh();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/tasks/${deleteTarget.id}/`);
      toast.success("Topshiriq o'chirildi.");
      if (selectedId === deleteTarget.id) closeDrawer();
      setDeleteTarget(null);
      if (data?.results.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        refresh();
      }
    } catch (requestError) {
      toast.error(getErrorMessage(requestError));
    } finally {
      setDeleting(false);
    }
  };

  const handleStatusChange = async (task: Task, status: TaskStatus) => {
    if (task.status === status) return;
    setStatusUpdatingId(task.id);
    setData((current) =>
      current
        ? {
            ...current,
            results: current.results.map((item) =>
              item.id === task.id
                ? {
                    ...item,
                    status,
                    status_display: STATUS_META[status].label,
                    is_overdue:
                      status === "completed" || status === "cancelled"
                        ? false
                        : item.is_overdue,
                  }
                : item,
            ),
          }
        : current,
    );
    try {
      await api.patch<Task>(`/tasks/${task.id}/status/`, { status });
      toast.success(`"${task.title}" holati "${STATUS_META[status].label}" ga o'zgartirildi.`);
      refresh();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError));
      refresh();
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("");
    setPriorityFilter("");
    setAssigneeFilter("");
    setClientFilter("");
    setPage(1);
  };

  const filtersActive = Boolean(
    search || statusFilter || priorityFilter || assigneeFilter || clientFilter,
  );

  const switchView = (next: ViewMode) => {
    if (next === view) return;
    setView(next);
    setPage(1);
  };

  const selectedInitial =
    selectedId != null
      ? data?.results.find((task) => task.id === selectedId) ?? null
      : null;

  const subtitle =
    user.role === "admin"
      ? "Barcha menejerlar va xodimlar topshiriqlarini yagona joyda nazorat qiling."
      : user.role === "manager"
        ? "O'zingiz yaratgan topshiriqlarni boshqaring va xodimlarga biriktiring."
        : "Sizga biriktirilgan topshiriqlar holatini yangilang va izoh qoldiring.";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Ish jarayoni"
        title="Topshiriqlar"
        subtitle={subtitle}
        actions={
          <>
            <span className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-500 shadow-sm sm:inline-flex">
              <ClipboardList className="h-4 w-4 text-slate-400" />
              {data?.count ?? 0} ta topshiriq
            </span>
            {user.role !== "employee" && (
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Yangi topshiriq
              </Button>
            )}
          </>
        }
      />

      <div className="card p-4 sm:p-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="relative w-full xl:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Sarlavha, mijoz yoki xodim..."
              className="input pl-10"
              aria-label="Topshiriqlarni qidirish"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <SelectInput
                aria-label="Holat bo'yicha filtr"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
                wrapperClassName="min-w-0 sm:w-[145px]"
                className="py-2 text-xs"
              >
                <option value="">Barcha holatlar</option>
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </SelectInput>
              <SelectInput
                aria-label="Muhimlik bo'yicha filtr"
                value={priorityFilter}
                onChange={(event) => {
                  setPriorityFilter(event.target.value);
                  setPage(1);
                }}
                wrapperClassName="min-w-0 sm:w-[135px]"
                className="py-2 text-xs"
              >
                <option value="">Muhimlik</option>
                {PRIORITY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </SelectInput>
            </div>

            {user.role !== "employee" && (
              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                <SelectInput
                  aria-label="Mas'ul xodim bo'yicha filtr"
                  value={assigneeFilter}
                  onChange={(event) => {
                    setAssigneeFilter(event.target.value);
                    setPage(1);
                  }}
                  wrapperClassName="min-w-0 sm:w-[150px]"
                  className="py-2 text-xs"
                >
                  <option value="">Mas&apos;ul</option>
                  {assignees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.full_name}
                    </option>
                  ))}
                </SelectInput>
                <SelectInput
                  aria-label="Mijoz bo'yicha filtr"
                  value={clientFilter}
                  onChange={(event) => {
                    setClientFilter(event.target.value);
                    setPage(1);
                  }}
                  wrapperClassName="min-w-0 sm:w-[155px]"
                  className="py-2 text-xs"
                >
                  <option value="">Mijoz</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.full_name}
                    </option>
                  ))}
                </SelectInput>
              </div>
            )}

            {filtersActive && (
              <Button
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                leftIcon={<X className="h-3.5 w-3.5" />}
              >
                Tozalash
              </Button>
            )}

            <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 sm:border-0 sm:pt-0">
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => switchView("table")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    view === "table"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <List className="h-3.5 w-3.5" /> Jadval
                </button>
                <button
                  type="button"
                  onClick={() => switchView("kanban")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    view === "kanban"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" /> Kanban
                </button>
              </div>
              <Button
                variant="secondary"
                size="icon"
                onClick={refresh}
                disabled={loading}
                aria-label="Yangilash"
                title="Yangilash"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="card p-5">
          <ErrorAlert message={error} />
          <Button variant="secondary" size="sm" className="mt-3" onClick={refresh}>
            Qayta urinish
          </Button>
        </div>
      )}

      {loading && !data && view === "table" && (
        <div className="card space-y-4 p-5">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex items-center gap-4">
              <Skeleton className="h-2 w-2 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-4 w-64" />
                <Skeleton className="mt-2 h-3 w-40" />
              </div>
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>
      )}

      {loading && !data && view === "kanban" && (
        <div className="grid gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, column) => (
            <div key={column} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
              <Skeleton className="h-5 w-28" />
              <div className="mt-4 space-y-2.5">
                <Skeleton className="h-28 w-full rounded-xl" />
                <Skeleton className="h-28 w-full rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      )}

      {data && data.count === 0 && !loading && (
        <div className="card">
          <EmptyState
            icon={filtersActive ? SlidersHorizontal : ClipboardList}
            title={
              filtersActive
                ? "Filtr bo'yicha topshiriq topilmadi"
                : user.role === "employee"
                  ? "Sizga hali topshiriq biriktirilmagan"
                  : "Hozircha topshiriqlar yo'q"
            }
            description={
              filtersActive
                ? "Qidiruv yoki filtrlarni o'zgartirib, qayta urinib ko'ring."
                : user.role === "employee"
                  ? "Menejer sizga topshiriq biriktirganda bu yerda ko'rinadi."
                  : "Birinchi topshiriqni yaratib, jamoa ishini rejalashtiring."
            }
            action={
              filtersActive ? (
                <Button variant="secondary" onClick={resetFilters}>
                  Filtrlarni tozalash
                </Button>
              ) : user.role !== "employee" ? (
                <Button onClick={openCreate}>
                  <Plus className="h-4 w-4" /> Yangi topshiriq
                </Button>
              ) : undefined
            }
          />
        </div>
      )}

      {data && data.count > 0 && view === "table" && (
        <div className="card overflow-hidden">
          <TaskTable
            tasks={data.results}
            user={user}
            onOpen={openTask}
            onEdit={openEdit}
            onDelete={setDeleteTarget}
          />
          <Pagination
            page={page}
            pageSize={pageSize}
            count={data.count}
            onPageChange={setPage}
            loading={loading}
          />
        </div>
      )}

      {data && data.count > 0 && view === "kanban" && (
        <div className="space-y-3">
          {data.count > 100 && (
            <p className="text-xs text-slate-500">
              Kanbanda birinchi 100 ta topshiriq ko&apos;rsatiladi. Aniqroq
              natija uchun filtrlardan foydalaning.
            </p>
          )}
          <KanbanBoard
            tasks={data.results}
            user={user}
            onOpen={openTask}
            onStatusChange={handleStatusChange}
            onCreate={user.role !== "employee" ? openCreate : undefined}
            updatingId={statusUpdatingId}
          />
        </div>
      )}

      <TaskModal
        open={modalOpen}
        task={editing}
        clients={clients}
        assignees={assignees}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
      />

      <TaskDrawer
        taskId={selectedId}
        initialTask={selectedInitial}
        assignees={assignees}
        user={user}
        onClose={closeDrawer}
        onChanged={refresh}
        onEdit={openEdit}
        onRequestDelete={setDeleteTarget}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Topshiriqni o'chirish"
        description={`"${deleteTarget?.title ?? ""}" topshirig'ini o'chirmoqchimisiz? Bu amalni ortga qaytarib bo'lmaydi.`}
        confirmLabel="O'chirish"
      />
    </div>
  );
}
