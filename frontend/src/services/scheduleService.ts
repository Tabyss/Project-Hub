import type {
    TaskStatus,
    ScheduleCategory,
    ScheduleTask,
    TaskStats,
    ScheduleFilters,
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

export const scheduleService = {
    // Categories
    getCategories: async (): Promise<ScheduleCategory[]> => {
        const { data } = await api.get("/schedule/categories");
        return data;
    },

    createCategory: async (
        payload: CategoryPayload,
    ): Promise<ScheduleCategory> => {
        const { data } = await api.post("/schedule/categories", payload);
        return data;
    },

    updateCategory: async (
        id: string,
        payload: Partial<CategoryPayload>,
    ): Promise<ScheduleCategory> => {
        const { data } = await api.put(`/schedule/categories/${id}`, payload);
        return data;
    },

    deleteCategory: async (id: string): Promise<void> => {
        await api.delete(`/schedule/categories/${id}`);
    },

    // Tasks
    getTasks: async (filters?: ScheduleFilters): Promise<ScheduleTask[]> => {
        const { data } = await api.get("/schedule/tasks", { params: filters });
        return data;
    },

    getStats: async (): Promise<TaskStats> => {
        const { data } = await api.get("/schedule/stats");
        return data;
    },

    createTask: async (payload: TaskPayload): Promise<ScheduleTask> => {
        const { data } = await api.post("/schedule/tasks", payload);
        return data;
    },

    updateTask: async (
        id: string,
        payload: Partial<TaskPayload>,
    ): Promise<ScheduleTask> => {
        const { data } = await api.put(`/schedule/tasks/${id}`, payload);
        return data;
    },

    deleteTask: async (id: string): Promise<void> => {
        await api.delete(`/schedule/tasks/${id}`);
    },

    // Subtasks / Checklist
    createSubtask: async (
        taskId: string,
        payload: { title: string; is_completed?: boolean },
    ) => {
        const { data } = await api.post(
            `/schedule/tasks/${taskId}/subtasks`,
            payload,
        );
        return data;
    },

    toggleSubtask: async (
        taskId: string,
        subtaskId: string,
        is_completed: boolean,
    ) => {
        const { data } = await api.patch(
            `/schedule/tasks/${taskId}/subtasks/${subtaskId}`,
            { is_completed },
        );
        return data;
    },

    deleteSubtask: async (taskId: string, subtaskId: string): Promise<void> => {
        await api.delete(`/schedule/tasks/${taskId}/subtasks/${subtaskId}`);
    },
};
