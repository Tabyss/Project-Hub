export type TaskStatus = "todo" | "in_progress" | "completed";

export interface ScheduleCategory {
  id: string;
  name: string;
  color: string;
}

export interface TaskSubtask {
  id: string;
  task_id: string;
  title: string;
  is_completed: boolean;
}

export interface ScheduleTask {
  id: string;
  user_id: string;
  category_id: string | null;
  category?: ScheduleCategory | null;
  title: string;
  description?: string | null;
  status: TaskStatus;
  labels: string[];
  start_time: string;
  end_time: string;
  subtasks: TaskSubtask[];
  created_at: string;
  updated_at: string;
}

export interface TaskStats {
  total: number;
  completed: number;
  in_progress: number;
  todo: number;
  completion_rate: number;
}

export interface ScheduleFilters {
  start_date?: string;
  end_date?: string;
  category_id?: string | null;
  status?: TaskStatus | null;
}

export interface RepeatRule {
    frequency: "daily" | "weekly" | "custom";
    days_of_week?: number[];
    occurrences: number;
    tz_offset_minutes: number;
}