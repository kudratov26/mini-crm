export type Role = "admin" | "manager" | "employee";
export type TaskStatus = "new" | "in_progress" | "completed" | "cancelled";
export type TaskPriority = "low" | "medium" | "high" | "urgent";

export interface User {
  id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  initials?: string;
  email: string;
  phone: string;
  role: Role;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface AssignableUser {
  id: string;
  full_name: string;
  email: string;
  role: Role;
}

export interface Client {
  id: string;
  full_name: string;
  company_name: string;
  phone: string;
  email: string;
  address: string;
  description: string;
  created_by: string;
  created_by_name: string;
  is_deleted: boolean;
  tasks_count: number;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  client: string;
  client_name: string;
  client_company: string;
  assigned_to: string | null;
  assigned_to_name: string | null;
  assigned_to_initials: string | null;
  created_by: string;
  created_by_name: string;
  status: TaskStatus;
  status_display: string;
  priority: TaskPriority;
  priority_display: string;
  due_date: string | null;
  is_overdue: boolean;
  comments_count: number;
  created_at: string;
  updated_at: string;
}

export interface TaskComment {
  id: string;
  task: string;
  user: string;
  user_name: string;
  user_role: Role;
  user_initials: string;
  comment: string;
  is_own: boolean;
  created_at: string;
  updated_at: string;
}

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface AuthResponse {
  user: User;
  access: string;
  refresh: string;
}

export interface DashboardSummary {
  role: Role;
  clients: {
    total: number;
    new_this_month: number;
  };
  tasks: {
    total: number;
    new: number;
    in_progress: number;
    completed: number;
    cancelled: number;
    overdue: number;
    completion_rate: number;
  };
  users: {
    total: number;
    active: number;
    admins: number;
    managers: number;
    employees: number;
  } | null;
  recent_tasks: Task[];
  overdue_tasks: Task[];
}

export interface DashboardTasks {
  by_status: Array<{ status: TaskStatus; label: string; count: number }>;
  by_priority: Array<{ priority: TaskPriority; label: string; count: number }>;
  by_assignee: Array<{ id: string | null; name: string; count: number }>;
  weekly: Array<{ date: string; created: number; completed: number }>;
}

export interface RegisterPayload {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  password: string;
  password_confirm: string;
}
