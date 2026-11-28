"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Mail,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UsersRound,
  UserX,
} from "lucide-react";

import { api, buildQuery } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ROLE_OPTIONS } from "@/lib/constants";
import { useDebounce } from "@/lib/hooks";
import { useToast } from "@/lib/toast";
import type { Paginated, User } from "@/lib/types";
import { formatDate, getErrorMessage } from "@/lib/utils";
import { UserModal } from "@/components/users/UserModal";
import { ErrorAlert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { SelectInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/Loader";

const PAGE_SIZE = 10;

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const router = useRouter();
  const toast = useToast();

  const [data, setData] = useState<Paginated<User> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<User | null>(null);
  const [deactivating, setDeactivating] = useState(false);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const debouncedSearch = useDebounce(search, 350);

  useEffect(() => {
    if (currentUser && currentUser.role !== "admin") {
      router.replace("/dashboard");
    }
  }, [currentUser, router]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get<Paginated<User>>(
        `/users/${buildQuery({
          page,
          page_size: PAGE_SIZE,
          search: debouncedSearch.trim(),
          role: roleFilter,
          is_active: statusFilter,
        })}`,
      );
      setData(response);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, roleFilter, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  if (!currentUser || currentUser.role !== "admin") return null;

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (target: User) => {
    setEditing(target);
    setModalOpen(true);
  };

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;
    setDeactivating(true);
    try {
      await api.post(`/users/${deactivateTarget.id}/deactivate/`);
      toast.success("Foydalanuvchi faolsizlantirildi.");
      setDeactivateTarget(null);
      await load();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError));
    } finally {
      setDeactivating(false);
    }
  };

  const handleActivate = async (target: User) => {
    setActivatingId(target.id);
    try {
      await api.post(`/users/${target.id}/activate/`);
      toast.success("Foydalanuvchi faollashtirildi.");
      await load();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError));
    } finally {
      setActivatingId(null);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setRoleFilter("");
    setStatusFilter("");
    setPage(1);
  };

  const filtersActive = Boolean(search || roleFilter || statusFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administrator"
        title="Foydalanuvchilar"
        subtitle="Xodimlarni yarating, rollarni boshqaring va hisoblarni faollashtiring yoki faolsizlantiring."
        actions={
          <>
            <span className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-500 shadow-sm sm:inline-flex">
              <UsersRound className="h-4 w-4 text-slate-400" />
              {data?.count ?? 0} ta foydalanuvchi
            </span>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Yangi foydalanuvchi
            </Button>
          </>
        }
      />

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Ism, email yoki telefon..."
              className="input pl-10"
              aria-label="Foydalanuvchilarni qidirish"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="grid grid-cols-2 gap-2">
              <SelectInput
                aria-label="Rol bo'yicha filtr"
                value={roleFilter}
                onChange={(event) => {
                  setRoleFilter(event.target.value);
                  setPage(1);
                }}
                wrapperClassName="min-w-0 sm:w-[145px]"
                className="py-2 text-xs"
              >
                <option value="">Barcha rollar</option>
                {ROLE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </SelectInput>
              <SelectInput
                aria-label="Holat bo'yicha filtr"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
                wrapperClassName="min-w-0 sm:w-[150px]"
                className="py-2 text-xs"
              >
                <option value="">Barcha holatlar</option>
                <option value="true">Faol</option>
                <option value="false">Faolsizlantirilgan</option>
              </SelectInput>
            </div>
            {filtersActive && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Tozalash
              </Button>
            )}
            <Button
              variant="secondary"
              size="icon"
              onClick={load}
              disabled={loading}
              aria-label="Yangilash"
              title="Yangilash"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>

        {error && (
          <div className="p-5">
            <ErrorAlert message={error} />
            <Button variant="secondary" size="sm" className="mt-3" onClick={load}>
              Qayta urinish
            </Button>
          </div>
        )}

        {loading && !data && (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="flex items-center gap-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="mt-2 h-3 w-56" />
                </div>
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="h-8 w-20" />
              </div>
            ))}
          </div>
        )}

        {!loading && data && data.count === 0 && (
          <EmptyState
            icon={UsersRound}
            title={filtersActive ? "Foydalanuvchi topilmadi" : "Hozircha foydalanuvchilar yo'q"}
            description={
              filtersActive
                ? "Qidiruv yoki filtrlarni o'zgartirib qayta urinib ko'ring."
                : "Birinchi xodim hisobini yaratib, jamoani shakllantiring."
            }
            action={
              filtersActive ? (
                <Button variant="secondary" onClick={resetFilters}>
                  Filtrlarni tozalash
                </Button>
              ) : (
                <Button onClick={openCreate}>
                  <UserPlus className="h-4 w-4" /> Yangi foydalanuvchi
                </Button>
              )
            }
          />
        )}

        {data && data.count > 0 && (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[860px]">
                <thead className="bg-slate-50/80">
                  <tr>
                    <th className="table-th">Foydalanuvchi</th>
                    <th className="table-th">Aloqa</th>
                    <th className="table-th">Rol</th>
                    <th className="table-th">Holat</th>
                    <th className="table-th">Yaratilgan</th>
                    <th className="table-th text-right">Amallar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.results.map((target) => {
                    const isSelf = target.id === currentUser.id;
                    return (
                      <tr key={target.id} className="transition hover:bg-slate-50/70">
                        <td className="table-td">
                          <div className="flex items-center gap-3">
                            <Avatar name={target.full_name} size="sm" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="truncate font-medium text-slate-900">
                                  {target.full_name}
                                </p>
                                {isSelf && (
                                  <span className="rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600">
                                    Siz
                                  </span>
                                )}
                              </div>
                              <p className="truncate text-xs text-slate-500">
                                {target.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="table-td">
                          <p className="text-xs text-slate-600">
                            {target.phone || "—"}
                          </p>
                        </td>
                        <td className="table-td">
                          <RoleBadge role={target.role} />
                        </td>
                        <td className="table-td">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${
                              target.is_active
                                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                : "bg-slate-100 text-slate-500 ring-slate-200"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                target.is_active ? "bg-emerald-500" : "bg-slate-400"
                              }`}
                            />
                            {target.is_active ? "Faol" : "Faolsiz"}
                          </span>
                        </td>
                        <td className="table-td whitespace-nowrap text-xs">
                          {formatDate(target.created_at)}
                        </td>
                        <td className="table-td">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(target)}
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                              aria-label="Tahrirlash"
                              title="Tahrirlash"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            {!isSelf &&
                              (target.is_active ? (
                                <button
                                  type="button"
                                  onClick={() => setDeactivateTarget(target)}
                                  className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                  aria-label="Faolsizlantirish"
                                  title="Faolsizlantirish"
                                >
                                  <UserX className="h-4 w-4" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleActivate(target)}
                                  disabled={activatingId === target.id}
                                  className="rounded-lg p-2 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-50"
                                  aria-label="Faollashtirish"
                                  title="Faollashtirish"
                                >
                                  <UserCheck className="h-4 w-4" />
                                </button>
                              ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-slate-100 lg:hidden">
              {data.results.map((target) => {
                const isSelf = target.id === currentUser.id;
                return (
                  <div key={target.id} className="p-4">
                    <div className="flex items-start gap-3">
                      <Avatar name={target.full_name} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {target.full_name}
                          </p>
                          {isSelf && (
                            <span className="rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600">
                              Siz
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs text-slate-500">
                          {target.email}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <RoleBadge role={target.role} />
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${
                              target.is_active
                                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                : "bg-slate-100 text-slate-500 ring-slate-200"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                target.is_active ? "bg-emerald-500" : "bg-slate-400"
                              }`}
                            />
                            {target.is_active ? "Faol" : "Faolsiz"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                      <div className="space-y-1 text-xs text-slate-500">
                        {target.phone && (
                          <p className="flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            {target.phone}
                          </p>
                        )}
                        <p className="flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          {target.email}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(target)}>
                          <Pencil className="h-3.5 w-3.5" /> Tahrirlash
                        </Button>
                        {!isSelf &&
                          (target.is_active ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-rose-600 hover:bg-rose-50"
                              onClick={() => setDeactivateTarget(target)}
                            >
                              <UserX className="h-3.5 w-3.5" />
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-emerald-600 hover:bg-emerald-50"
                              loading={activatingId === target.id}
                              onClick={() => handleActivate(target)}
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                            </Button>
                          ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              count={data.count}
              onPageChange={setPage}
              loading={loading}
            />
          </>
        )}
      </div>

      <UserModal
        open={modalOpen}
        user={editing}
        currentUserId={currentUser.id}
        onClose={() => setModalOpen(false)}
        onSaved={load}
      />

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={handleDeactivate}
        loading={deactivating}
        title="Foydalanuvchini faolsizlantirish"
        description={`"${deactivateTarget?.full_name ?? ""}" hisobini faolsizlantirmoqchimisiz? U tizimga kira olmaydi, ammo ma'lumotlari saqlanib qoladi.`}
        confirmLabel="Faolsizlantirish"
      />
    </div>
  );
}
