"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  ClipboardList,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";

import { api, buildQuery } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useDebounce } from "@/lib/hooks";
import { useToast } from "@/lib/toast";
import type { Client, Paginated } from "@/lib/types";
import { formatDate, getErrorMessage } from "@/lib/utils";
import { ClientModal } from "@/components/clients/ClientModal";
import { ErrorAlert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { SelectInput, TextInput } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/Loader";

const PAGE_SIZE = 10;

export default function ClientsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();

  const [data, setData] = useState<Paginated<Client> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [ordering, setOrdering] = useState("-created_at");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState(false);
  const debouncedSearch = useDebounce(search, 350);

  useEffect(() => {
    if (user && user.role === "employee") {
      router.replace("/dashboard");
    }
  }, [user, router]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get<Paginated<Client>>(
        `/clients/${buildQuery({
          page,
          page_size: PAGE_SIZE,
          search: debouncedSearch.trim(),
          ordering,
        })}`,
      );
      setData(response);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, ordering]);

  useEffect(() => {
    load();
  }, [load]);

  if (!user || user.role === "employee") return null;

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (client: Client) => {
    setEditing(client);
    setModalOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/clients/${deleteTarget.id}/`);
      toast.success("Mijoz o'chirildi.");
      setDeleteTarget(null);
      if (data && data.results.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await load();
      }
    } catch (requestError) {
      toast.error(getErrorMessage(requestError));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="CRM"
        title="Mijozlar"
        subtitle="Mijozlar bazasini boshqaring, qidiring va topshiriqlar bilan bog'lang."
        actions={
          <>
            <span className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-500 shadow-sm sm:inline-flex">
              <Building2 className="h-4 w-4 text-slate-400" />
              {data?.count ?? 0} ta mijoz
            </span>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Yangi mijoz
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
              placeholder="Ism, kompaniya, telefon yoki email..."
              className="input pl-10"
              aria-label="Mijozlarni qidirish"
            />
          </div>
          <div className="flex items-center gap-2">
            <SelectInput
              aria-label="Saralash"
              value={ordering}
              onChange={(event) => {
                setOrdering(event.target.value);
                setPage(1);
              }}
              wrapperClassName="w-full sm:w-auto"
              className="py-2"
            >
              <option value="-created_at">Yangi birinchi</option>
              <option value="full_name">Ism (A–Z)</option>
              <option value="company_name">Kompaniya (A–Z)</option>
              <option value="created_at">Eski birinchi</option>
            </SelectInput>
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
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="mt-2 h-3 w-32" />
                </div>
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-16" />
              </div>
            ))}
          </div>
        )}

        {!loading && data && data.count === 0 && (
          <EmptyState
            icon={Building2}
            title={debouncedSearch ? "Mijoz topilmadi" : "Hozircha mijozlar yo'q"}
            description={
              debouncedSearch
                ? "Qidiruv shartlarini o'zgartirib qayta urinib ko'ring."
                : "Birinchi mijozni qo'shib, topshiriqlar yaratishni boshlang."
            }
            action={
              !debouncedSearch ? (
                <Button onClick={openCreate}>
                  <Plus className="h-4 w-4" /> Yangi mijoz
                </Button>
              ) : undefined
            }
          />
        )}

        {data && data.count > 0 && (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[820px]">
                <thead className="bg-slate-50/80">
                  <tr>
                    <th className="table-th">Mijoz</th>
                    <th className="table-th">Aloqa</th>
                    <th className="table-th">Manzil</th>
                    <th className="table-th">Topshiriqlar</th>
                    <th className="table-th">Mas&apos;ul</th>
                    <th className="table-th">Yaratilgan</th>
                    <th className="table-th text-right">Amallar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.results.map((client) => (
                    <tr key={client.id} className="group transition hover:bg-slate-50/70">
                      <td className="table-td">
                        <div className="flex items-center gap-3">
                          <Avatar name={client.full_name} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900">
                              {client.full_name}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {client.company_name || "Kompaniya ko'rsatilmagan"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="table-td">
                        <div className="space-y-0.5 text-xs">
                          {client.phone ? (
                            <p className="flex items-center gap-1.5 text-slate-600">
                              <Phone className="h-3 w-3 text-slate-400" /> {client.phone}
                            </p>
                          ) : null}
                          {client.email ? (
                            <p className="flex items-center gap-1.5 text-slate-500">
                              <Mail className="h-3 w-3 text-slate-400" /> {client.email}
                            </p>
                          ) : null}
                          {!client.phone && !client.email && (
                            <span className="text-slate-400">—</span>
                          )}
                        </div>
                      </td>
                      <td className="table-td max-w-[200px]">
                        <p className="truncate text-xs text-slate-500">
                          {client.address || "—"}
                        </p>
                      </td>
                      <td className="table-td">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                          <ClipboardList className="h-3 w-3" />
                          {client.tasks_count}
                        </span>
                      </td>
                      <td className="table-td text-xs">{client.created_by_name}</td>
                      <td className="table-td whitespace-nowrap text-xs">
                        {formatDate(client.created_at)}
                      </td>
                      <td className="table-td">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(client)}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                            aria-label="Tahrirlash"
                            title="Tahrirlash"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(client)}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            aria-label="O'chirish"
                            title="O'chirish"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-slate-100 lg:hidden">
              {data.results.map((client) => (
                <div key={client.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <Avatar name={client.full_name} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {client.full_name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {client.company_name || "Kompaniya ko'rsatilmagan"}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700">
                      <ClipboardList className="h-3 w-3" /> {client.tasks_count}
                    </span>
                  </div>
                  <div className="mt-3 space-y-1.5 pl-[52px] text-xs text-slate-500">
                    {client.phone && (
                      <p className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-slate-400" /> {client.phone}
                      </p>
                    )}
                    {client.email && (
                      <p className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 text-slate-400" /> {client.email}
                      </p>
                    )}
                    {client.address && (
                      <p className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{client.address}</span>
                      </p>
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                    <p className="text-[11px] text-slate-400">
                      {formatDate(client.created_at)} · {client.created_by_name}
                    </p>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(client)}>
                        <Pencil className="h-3.5 w-3.5" /> Tahrirlash
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-600 hover:bg-rose-50"
                        onClick={() => setDeleteTarget(client)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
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

      <ClientModal
        open={modalOpen}
        client={editing}
        onClose={() => setModalOpen(false)}
        onSaved={load}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Mijozni o'chirish"
        description={`"${deleteTarget?.full_name ?? ""}" mijozini o'chirmoqchimisiz? Mijoz arxivlanadi va ro'yxatdan yashiriladi.`}
        confirmLabel="O'chirish"
      />
    </div>
  );
}
