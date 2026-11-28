"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  Building2,
  CalendarDays,
  Check,
  Clock3,
  MessageSquare,
  Pencil,
  Send,
  Trash2,
  UserCog,
  UserRound,
  X,
} from "lucide-react";

import { api } from "@/lib/api";
import { ROLE_LABELS, STATUS_META, STATUS_OPTIONS } from "@/lib/constants";
import { useToast } from "@/lib/toast";
import type {
  AssignableUser,
  Paginated,
  Task,
  TaskComment,
  TaskStatus,
  User,
} from "@/lib/types";
import {
  cn,
  formatDate,
  formatDateTime,
  getErrorMessage,
} from "@/lib/utils";
import { ErrorAlert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import {
  OverdueBadge,
  PriorityBadge,
  StatusBadge,
} from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SelectInput, TextArea } from "@/components/ui/Field";
import { Skeleton } from "@/components/ui/Loader";

function InfoTile({
  icon,
  label,
  value,
  sub,
  tone = "default",
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: "default" | "danger";
}) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-3">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
        {icon}
        {label}
      </div>
      <div
        className={cn(
          "mt-1.5 text-sm font-medium",
          tone === "danger" ? "text-rose-600" : "text-slate-900",
        )}
      >
        {value}
      </div>
      {sub && <div className="mt-0.5 text-xs text-slate-500">{sub}</div>}
    </div>
  );
}

export function TaskDrawer({
  taskId,
  initialTask,
  assignees,
  user,
  onClose,
  onChanged,
  onEdit,
  onRequestDelete,
}: {
  taskId: string | null;
  initialTask: Task | null;
  assignees: AssignableUser[];
  user: User;
  onClose: () => void;
  onChanged: () => void;
  onEdit: (task: Task) => void;
  onRequestDelete: (task: Task) => void;
}) {
  const toast = useToast();
  const [mounted, setMounted] = useState(false);
  const [task, setTask] = useState<Task | null>(null);
  const [comments, setComments] = useState<Paginated<TaskComment> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [assignUpdating, setAssignUpdating] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [addingComment, setAddingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [savingComment, setSavingComment] = useState(false);
  const [commentToDelete, setCommentToDelete] = useState<TaskComment | null>(null);
  const [deletingComment, setDeletingComment] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const load = useCallback(async () => {
    if (!taskId) return;
    setLoading(true);
    setError("");
    try {
      const [taskData, commentData] = await Promise.all([
        api.get<Task>(`/tasks/${taskId}/`),
        api.get<Paginated<TaskComment>>(
          `/tasks/${taskId}/comments/?page_size=100`,
        ),
      ]);
      setTask(taskData);
      setComments(commentData);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    if (!taskId) {
      setTask(null);
      setComments(null);
      return;
    }
    setTask(initialTask && initialTask.id === taskId ? initialTask : null);
    setCommentText("");
    setEditingCommentId(null);
    setCommentToDelete(null);
    load();
    // Initial task is only a fast placeholder; fetching the fresh record is authoritative.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId, load]);

  useEffect(() => {
    if (!taskId) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [taskId, onClose]);

  if (!mounted || !taskId) return null;

  const canManage =
    task && (user.role === "admin" || task.created_by === user.id);
  const canChangeStatus =
    task &&
    (user.role === "admin" ||
      task.created_by === user.id ||
      task.assigned_to === user.id);
  const commentList = comments?.results ?? [];

  const updateStatus = async (status: TaskStatus) => {
    if (!task || status === task.status) return;
    setStatusUpdating(true);
    try {
      const updated = await api.patch<Task>(`/tasks/${task.id}/status/`, {
        status,
      });
      setTask(updated);
      toast.success("Topshiriq holati yangilandi.");
      onChanged();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError));
    } finally {
      setStatusUpdating(false);
    }
  };

  const updateAssignee = async (value: string) => {
    if (!task) return;
    setAssignUpdating(true);
    try {
      const updated = await api.patch<Task>(`/tasks/${task.id}/assign/`, {
        assigned_to: value || null,
      });
      setTask(updated);
      toast.success(
        updated.assigned_to_name
          ? `Topshiriq ${updated.assigned_to_name}ga biriktirildi.`
          : "Topshiriq biriktirish bekor qilindi.",
      );
      onChanged();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError));
    } finally {
      setAssignUpdating(false);
    }
  };

  const submitComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!task || !commentText.trim()) return;
    setAddingComment(true);
    try {
      await api.post<TaskComment>(`/tasks/${task.id}/comments/`, {
        comment: commentText.trim(),
      });
      setCommentText("");
      const refreshed = await api.get<Paginated<TaskComment>>(
        `/tasks/${task.id}/comments/?page_size=100`,
      );
      setComments(refreshed);
      setTask((current) =>
        current ? { ...current, comments_count: refreshed.count } : current,
      );
      toast.success("Izoh qo'shildi.");
      onChanged();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError));
    } finally {
      setAddingComment(false);
    }
  };

  const saveComment = async (commentId: string) => {
    if (!editText.trim()) {
      toast.error("Izoh bo'sh bo'lishi mumkin emas.");
      return;
    }
    setSavingComment(true);
    try {
      await api.patch(`/comments/${commentId}/`, { comment: editText.trim() });
      setEditingCommentId(null);
      setEditText("");
      await load();
      toast.success("Izoh yangilandi.");
    } catch (requestError) {
      toast.error(getErrorMessage(requestError));
    } finally {
      setSavingComment(false);
    }
  };

  const deleteComment = async () => {
    if (!task || !commentToDelete) return;
    setDeletingComment(true);
    try {
      await api.delete(`/comments/${commentToDelete.id}/`);
      setCommentToDelete(null);
      const refreshed = await api.get<Paginated<TaskComment>>(
        `/tasks/${task.id}/comments/?page_size=100`,
      );
      setComments(refreshed);
      setTask((current) =>
        current ? { ...current, comments_count: refreshed.count } : current,
      );
      toast.success("Izoh o'chirildi.");
      onChanged();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError));
    } finally {
      setDeletingComment(false);
    }
  };

  const assigneeOptions = [...assignees];
  if (
    task?.assigned_to &&
    !assigneeOptions.some((employee) => employee.id === task.assigned_to)
  ) {
    assigneeOptions.push({
      id: task.assigned_to,
      full_name: task.assigned_to_name || "Nofaol xodim",
      email: "",
      role: "employee",
    });
  }

  return createPortal(
    <div className="fixed inset-0 z-40">
      <button
        type="button"
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
        aria-label="Panelni yopish"
      />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-xl flex-col bg-white shadow-2xl animate-slide-in-right">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-indigo-600">
              Topshiriq
            </p>
            {task ? (
              <>
                <h2 className="mt-1 text-lg font-semibold leading-6 text-slate-900">
                  {task.title}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <StatusBadge status={task.status} />
                  <PriorityBadge priority={task.priority} />
                  {task.is_overdue && <OverdueBadge />}
                </div>
              </>
            ) : (
              <div className="mt-2 space-y-2">
                <Skeleton className="h-5 w-64" />
                <Skeleton className="h-5 w-32" />
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {task && canManage && (
              <>
                <button
                  type="button"
                  onClick={() => onEdit(task)}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                  aria-label="Tahrirlash"
                  title="Tahrirlash"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDelete(task)}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  aria-label="O'chirish"
                  title="O'chirish"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Yopish"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {error && (
            <div className="mb-4">
              <ErrorAlert message={error} />
              <Button variant="secondary" size="sm" className="mt-3" onClick={load}>
                Qayta urinish
              </Button>
            </div>
          )}

          {loading && !task && (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          )}

          {task && (
            <div className="space-y-6">
              {canChangeStatus && (
                <section>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Holatni o&apos;zgartirish
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {STATUS_OPTIONS.map((option) => {
                      const meta = STATUS_META[option.value];
                      const active = task.status === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          disabled={statusUpdating}
                          onClick={() => updateStatus(option.value)}
                          className={cn(
                            "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60",
                            active
                              ? `${meta.badge} border-transparent`
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                          )}
                        >
                          <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
                          {option.label}
                          {active && <Check className="h-3.5 w-3.5" />}
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {canManage && (
                <section>
                  <SelectInput
                    label="Mas'ul xodim"
                    value={task.assigned_to ?? ""}
                    onChange={(event) => updateAssignee(event.target.value)}
                    disabled={assignUpdating}
                    hint={
                      assignUpdating ? "Saqlanmoqda..." : "Topshiriqni xodimga biriktiring."
                    }
                  >
                    <option value="">Biriktirilmagan</option>
                    {assigneeOptions.map((employee) => (
                      <option key={employee.id} value={employee.id}>
                        {employee.full_name}
                        {employee.email ? ` — ${employee.email}` : ""}
                      </option>
                    ))}
                  </SelectInput>
                </section>
              )}

              <section className="grid gap-3 sm:grid-cols-2">
                <InfoTile
                  icon={<Building2 className="h-3.5 w-3.5" />}
                  label="Mijoz"
                  value={task.client_name}
                  sub={task.client_company || undefined}
                />
                <InfoTile
                  icon={<UserRound className="h-3.5 w-3.5" />}
                  label="Mas'ul"
                  value={task.assigned_to_name || "Biriktirilmagan"}
                />
                <InfoTile
                  icon={<UserCog className="h-3.5 w-3.5" />}
                  label="Yaratgan"
                  value={task.created_by_name}
                />
                <InfoTile
                  icon={<CalendarDays className="h-3.5 w-3.5" />}
                  label="Muddat"
                  value={formatDate(task.due_date)}
                  tone={task.is_overdue ? "danger" : "default"}
                />
                <InfoTile
                  icon={<Clock3 className="h-3.5 w-3.5" />}
                  label="Yaratilgan"
                  value={formatDateTime(task.created_at)}
                  sub={`Yangilangan: ${formatDateTime(task.updated_at)}`}
                />
                <InfoTile
                  icon={<MessageSquare className="h-3.5 w-3.5" />}
                  label="Izohlar"
                  value={`${task.comments_count} ta`}
                />
              </section>

              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Tavsif
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                  {task.description || "Tavsif kiritilmagan."}
                </p>
              </section>

              <section className="border-t border-slate-100 pt-5">
                <div className="mb-4 flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-slate-400" />
                  <h3 className="text-sm font-semibold text-slate-900">Izohlar</h3>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
                    {comments?.count ?? task.comments_count}
                  </span>
                </div>

                {loading && !comments && (
                  <div className="space-y-3">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                  </div>
                )}

                {comments && commentList.length === 0 && (
                  <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-400">
                    Hozircha izohlar yo&apos;q. Birinchi bo&apos;lib fikr
                    qoldiring.
                  </p>
                )}

                <div className="space-y-4">
                  {commentList.map((comment) => (
                    <div key={comment.id} className="flex gap-3">
                      <Avatar name={comment.user_name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <p className="text-xs font-semibold text-slate-900">
                            {comment.user_name}
                          </p>
                          <span className="text-[11px] text-slate-400">
                            {ROLE_LABELS[comment.user_role]}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            · {formatDateTime(comment.created_at)}
                          </span>
                          {comment.is_own && (
                            <span className="rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600">
                              Siz
                            </span>
                          )}
                        </div>

                        {editingCommentId === comment.id ? (
                          <div className="mt-2 space-y-2">
                            <TextArea
                              value={editText}
                              onChange={(event) => setEditText(event.target.value)}
                              rows={2}
                              aria-label="Izohni tahrirlash"
                            />
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                loading={savingComment}
                                onClick={() => saveComment(comment.id)}
                              >
                                Saqlash
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setEditingCommentId(null);
                                  setEditText("");
                                }}
                              >
                                Bekor qilish
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="mt-1.5 whitespace-pre-wrap rounded-xl rounded-tl-sm bg-slate-50 px-3.5 py-2.5 text-sm leading-6 text-slate-600">
                              {comment.comment}
                            </p>
                            {comment.is_own && (
                              <div className="mt-1 flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCommentId(comment.id);
                                    setEditText(comment.comment);
                                  }}
                                  className="rounded px-1.5 py-1 text-[11px] font-medium text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600"
                                >
                                  Tahrirlash
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCommentToDelete(comment)}
                                  className="rounded px-1.5 py-1 text-[11px] font-medium text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                >
                                  O&apos;chirish
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={submitComment} className="mt-5 space-y-2">
                  <TextArea
                    value={commentText}
                    onChange={(event) => setCommentText(event.target.value)}
                    placeholder="Izoh yozing..."
                    rows={3}
                    aria-label="Yangi izoh"
                  />
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      size="sm"
                      loading={addingComment}
                      disabled={!commentText.trim()}
                    >
                      <Send className="h-3.5 w-3.5" />
                      Izoh qoldirish
                    </Button>
                  </div>
                </form>
              </section>
            </div>
          )}
        </div>
      </aside>

      <ConfirmDialog
        open={Boolean(commentToDelete)}
        onClose={() => setCommentToDelete(null)}
        onConfirm={deleteComment}
        loading={deletingComment}
        title="Izohni o'chirish"
        description="Ushbu izohni o'chirmoqchimisiz? Bu amalni ortga qaytarib bo'lmaydi."
        confirmLabel="O'chirish"
      />
    </div>,
    document.body,
  );
}
