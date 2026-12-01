import type {
    ScheduleCategory,
    ScheduleTask,
    TaskStats,
    ScheduleFilters,
    TaskStatus,
} from "../types/schedule.types";
import api from "./api";

export interface CategoryPayload {
    name: string;
    color: string;
}

export interface TaskPayload {
    title: string;
    description?: string | null;
    category_id?: string | null;
    status?: TaskStatus;
    labels?: string[];
    start_time: string;
    end_time: string;
    subtasks?: { title: string; is_completed?: boolean }[];
}

export interface SubtaskPayload {
    title: string;
    is_completed?: boolean;
}

export const scheduleService = {
    // ========================
    // Categories
    // ========================
    getCategories: async (): Promise<ScheduleCategory[]> => {
        const { data } = await api.get<ScheduleCategory[]>(
            "/schedule/categories",
        );
        return data;
    },

    createCategory: async (
        payload: CategoryPayload,
    ): Promise<ScheduleCategory> => {
        const { data } = await api.post<ScheduleCategory>(
            "/schedule/categories",
            payload,
        );
        return data;
    },

    updateCategory: async (
        id: string,
        payload: Partial<CategoryPayload>,
    ): Promise<ScheduleCategory> => {
        const { data } = await api.put<ScheduleCategory>(
            `/schedule/categories/${id}`,
            payload,
        );
        return data;
    },

    deleteCategory: async (id: string): Promise<void> => {
        await api.delete(`/schedule/categories/${id}`);
    },

    // ========================
    // Tasks
    // ========================
    getTasks: async (filters?: ScheduleFilters): Promise<ScheduleTask[]> => {
        const cleanParams = filters
            ? Object.fromEntries(
                  Object.entries(filters).filter(
                      ([, value]) =>
                          value !== undefined &&
                          value !== null &&
                          value !== "",
                  ),
              )
            : undefined;

        const { data } = await api.get<ScheduleTask[]>("/schedule/tasks", {
            params: cleanParams,
        });
        return data;
    },

    getStats: async (): Promise<TaskStats> => {
        const { data } = await api.get<TaskStats>("/schedule/stats");
        return data;
    },

    createTask: async (payload: TaskPayload): Promise<ScheduleTask> => {
        const { data } = await api.post<ScheduleTask>(
            "/schedule/tasks",
            payload,
        );
        return data;
    },

    updateTask: async (
        id: string,
        payload: Partial<TaskPayload>,
    ): Promise<ScheduleTask> => {
        const { data } = await api.put<ScheduleTask>(
            `/schedule/tasks/${id}`,
            payload,
        );
        return data;
    },

    deleteTask: async (id: string): Promise<void> => {
        await api.delete(`/schedule/tasks/${id}`);
    },

    // ========================
    // Subtasks / Checklist
    // ========================
    createSubtask: async (
        taskId: string,
        payload: SubtaskPayload,
    ): Promise<ScheduleTask> => {
        const { data } = await api.post<ScheduleTask>(
            `/schedule/tasks/${taskId}/subtasks`,
            payload,
        );
        return data;
    },

    toggleSubtask: async (
        _taskId: string,
        subtaskId: string,
        is_completed?: boolean,
    ): Promise<ScheduleTask> => {
        const { data } = await api.patch<ScheduleTask>(
            `/schedule/subtasks/${subtaskId}/toggle`,
            is_completed !== undefined ? { is_completed } : undefined,
        );
        return data;
    },

    deleteSubtask: async (taskId: string, subtaskId: string): Promise<void> => {
        await api.delete(`/schedule/tasks/${taskId}/subtasks/${subtaskId}`);
    },
};