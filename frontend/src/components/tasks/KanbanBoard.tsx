"use client";

import { useState } from "react";
import {
  CalendarDays,
  GripVertical,
  MessageSquare,
  Plus,
} from "lucide-react";

import { PRIORITY_META, STATUS_OPTIONS } from "@/lib/constants";
import type { Task, TaskStatus, User } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { PriorityBadge } from "@/components/ui/Badge";

export function KanbanBoard({
  tasks,
  user,
  onOpen,
  onStatusChange,
  onCreate,
  updatingId,
}: {
  tasks: Task[];
  user: User;
  onOpen: (task: Task) => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onCreate?: () => void;
  updatingId?: string | null;
}) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<TaskStatus | null>(null);

  const handleDrop = (status: TaskStatus) => {
    const task = tasks.find((item) => item.id === draggingId);
    setDraggingId(null);
    setOverColumn(null);
    if (task && task.status !== status) {
      onStatusChange(task, status);
    }
  };

  return (
    <div className="flex snap-x gap-4 overflow-x-auto pb-2 xl:grid xl:grid-cols-4 xl:overflow-visible">
      {STATUS_OPTIONS.map((column) => {
        const columnTasks = tasks.filter((task) => task.status === column.value);
        const meta = PRIORITY_META;
        void meta;
        return (
          <section
            key={column.value}
            className={cn(
              "flex min-w-[276px] snap-start flex-col rounded-2xl border bg-slate-50/80 transition xl:min-w-0",
              overColumn === column.value
                ? "border-indigo-300 ring-2 ring-indigo-500/10"
                : "border-slate-200/80",
            )}
            onDragOver={(event) => {
              event.preventDefault();
              setOverColumn(column.value);
            }}
            onDragLeave={(event) => {
              if (event.currentTarget === event.target) {
                setOverColumn(null);
              }
            }}
            onDrop={(event) => {
              event.preventDefault();
              handleDrop(column.value);
            }}
          >
            <div className="flex items-center justify-between gap-2 px-3.5 py-3">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    column.value === "new" && "bg-sky-500",
                    column.value === "in_progress" && "bg-amber-500",
                    column.value === "completed" && "bg-emerald-500",
                    column.value === "cancelled" && "bg-slate-400",
                  )}
                />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  {column.label}
                </h3>
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-200">
                  {columnTasks.length}
                </span>
              </div>
              {onCreate && column.value === "new" && (
                <button
                  type="button"
                  onClick={onCreate}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-indigo-600"
                  aria-label="Yangi topshiriq"
                  title="Yangi topshiriq"
                >
                  <Plus className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex min-h-[140px] flex-1 flex-col gap-2.5 px-2.5 pb-3">
              {columnTasks.length === 0 && (
                <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-400">
                  Topshiriq yo&apos;q
                </div>
              )}

              {columnTasks.map((task) => {
                const canDrag =
                  user.role === "admin" ||
                  task.created_by === user.id ||
                  task.assigned_to === user.id;
                return (
                  <article
                    key={task.id}
                    draggable={canDrag}
                    onDragStart={(event) => {
                      if (!canDrag) return;
                      setDraggingId(task.id);
                      event.dataTransfer.setData("text/plain", task.id);
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setOverColumn(null);
                    }}
                    onClick={() => onOpen(task)}
                    className={cn(
                      "group cursor-pointer rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-indigo-200 hover:shadow-card",
                      canDrag && "active:cursor-grabbing",
                      draggingId === task.id && "opacity-50",
                      updatingId === task.id && "animate-pulse",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-2 flex-1 text-sm font-semibold leading-5 text-slate-900">
                        {task.title}
                      </p>
                      {canDrag && (
                        <GripVertical className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 opacity-0 transition group-hover:opacity-100" />
                      )}
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {task.client_name}
                    </p>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <PriorityBadge priority={task.priority} />
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 text-[11px] font-medium",
                          task.is_overdue ? "text-rose-600" : "text-slate-400",
                        )}
                      >
                        <CalendarDays className="h-3 w-3" />
                        {formatDate(task.due_date)}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                        <MessageSquare className="h-3.5 w-3.5" />
                        {task.comments_count}
                      </span>
                      <Avatar name={task.assigned_to_name} size="xs" />
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
