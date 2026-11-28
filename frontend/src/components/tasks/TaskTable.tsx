"use client";

import {
  CalendarDays,
  ChevronRight,
  MessageSquare,
  Pencil,
  Trash2,
} from "lucide-react";

import { PRIORITY_META } from "@/lib/constants";
import type { Task, User } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import {
  OverdueBadge,
  PriorityBadge,
  StatusBadge,
} from "@/components/ui/Badge";

function canManage(task: Task, user: User): boolean {
  return user.role === "admin" || task.created_by === user.id;
}

export function TaskTable({
  tasks,
  user,
  onOpen,
  onEdit,
  onDelete,
}: {
  tasks: Task[];
  user: User;
  onOpen: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}) {
  return (
    <>
      <div className="hidden overflow-x-auto xl:block">
        <table className="w-full min-w-[900px]">
          <thead className="bg-slate-50/80">
            <tr>
              <th className="table-th">Topshiriq</th>
              <th className="table-th">Mas&apos;ul</th>
              <th className="table-th">Muhimlik</th>
              <th className="table-th">Holat</th>
              <th className="table-th">Muddat</th>
              <th className="table-th hidden min-[1440px]:table-cell">Izohlar</th>
              <th className="table-th text-right">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tasks.map((task) => (
              <tr
                key={task.id}
                onClick={() => onOpen(task)}
                className="group cursor-pointer transition hover:bg-slate-50/70"
              >
                <td className="table-td">
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${PRIORITY_META[task.priority].dot}`}
                    />
                    <div className="min-w-0">
                      <p className="max-w-[260px] truncate font-medium text-slate-900">
                        {task.title}
                      </p>
                      <p className="mt-0.5 max-w-[260px] truncate text-xs text-slate-500">
                        {task.client_name}
                        {task.client_company ? ` · ${task.client_company}` : ""}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="table-td">
                  <div className="flex items-center gap-2">
                    <Avatar name={task.assigned_to_name} size="xs" />
                    <span className="max-w-[110px] truncate text-xs">
                      {task.assigned_to_name || "Biriktirilmagan"}
                    </span>
                  </div>
                </td>
                <td className="table-td">
                  <PriorityBadge priority={task.priority} />
                </td>
                <td className="table-td">
                  <StatusBadge status={task.status} />
                </td>
                <td className="table-td whitespace-nowrap">
                  <span
                    className={
                      task.is_overdue
                        ? "text-xs font-semibold text-rose-600"
                        : "text-xs text-slate-600"
                    }
                  >
                    {formatDate(task.due_date)}
                  </span>
                  {task.is_overdue && <OverdueBadge className="ml-2" />}
                </td>
                <td className="table-td hidden min-[1440px]:table-cell">
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <MessageSquare className="h-3.5 w-3.5" />
                    {task.comments_count}
                  </span>
                </td>
                <td className="table-td">
                  <div className="flex items-center justify-end gap-1">
                    {canManage(task, user) && (
                      <>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            onEdit(task);
                          }}
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                          aria-label="Tahrirlash"
                          title="Tahrirlash"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            onDelete(task);
                          }}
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
                      onClick={(event) => {
                        event.stopPropagation();
                        onOpen(task);
                      }}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                      aria-label="Batafsil"
                      title="Batafsil"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-slate-100 xl:hidden">
        {tasks.map((task) => (
          <div
            key={task.id}
            className="cursor-pointer p-4 transition hover:bg-slate-50/70"
            onClick={() => onOpen(task)}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-5 text-slate-900">
                  {task.title}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {task.client_name}
                  {task.client_company ? ` · ${task.client_company}` : ""}
                </p>
              </div>
              <StatusBadge status={task.status} className="shrink-0" />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <PriorityBadge priority={task.priority} />
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${
                  task.is_overdue
                    ? "bg-rose-50 text-rose-600 ring-rose-200"
                    : "bg-slate-50 text-slate-500 ring-slate-200"
                }`}
              >
                <CalendarDays className="h-3 w-3" />
                {formatDate(task.due_date)}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <MessageSquare className="h-3.5 w-3.5" /> {task.comments_count}
              </span>
              <span className="ml-auto flex items-center gap-1.5 text-xs text-slate-500">
                <Avatar name={task.assigned_to_name} size="xs" />
                <span className="max-w-[100px] truncate">
                  {task.assigned_to_name || "Biriktirilmagan"}
                </span>
              </span>
            </div>

            {canManage(task, user) && (
              <div className="mt-3 flex items-center justify-end gap-1 border-t border-slate-100 pt-2">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onEdit(task);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600"
                >
                  <Pencil className="h-3.5 w-3.5" /> Tahrirlash
                </button>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onDelete(task);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> O&apos;chirish
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
