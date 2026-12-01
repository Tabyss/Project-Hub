import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
    scheduleService,
    type CategoryPayload,
    type TaskPayload,
} from "../../services/scheduleService";
import type { ScheduleFilters } from "../../types/schedule.types";

export const scheduleKeys = {
    all: ["schedule"] as const,
    categories: () => [...scheduleKeys.all, "categories"] as const,
    tasks: () => [...scheduleKeys.all, "tasks"] as const,
    taskList: (filters?: ScheduleFilters) =>
        [...scheduleKeys.tasks(), { filters }] as const,
    stats: () => [...scheduleKeys.all, "stats"] as const,
};

// ========================
// CATEGORIES
// ========================

export function useScheduleCategories() {
    return useQuery({
        queryKey: scheduleKeys.categories(),
        queryFn: scheduleService.getCategories,
        staleTime: 1000 * 60 * 5, // 5 menit
    });
}

export function useCreateCategory() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: CategoryPayload) =>
            scheduleService.createCategory(payload),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: scheduleKeys.categories() });
        },
    });
}

export function useUpdateCategory() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({
            id,
            payload,
        }: {
            id: string;
            payload: Partial<CategoryPayload>;
        }) => scheduleService.updateCategory(id, payload),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: scheduleKeys.categories() });
            qc.invalidateQueries({ queryKey: scheduleKeys.tasks() });
        },
    });
}

export function useDeleteCategory() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => scheduleService.deleteCategory(id),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: scheduleKeys.categories() });
            qc.invalidateQueries({ queryKey: scheduleKeys.tasks() });
            qc.invalidateQueries({ queryKey: scheduleKeys.stats() });
        },
    });
}

// ========================
// TASKS & STATS
// ========================

export function useScheduleTasks(filters?: ScheduleFilters) {
    return useQuery({
        queryKey: scheduleKeys.taskList(filters),
        queryFn: () => scheduleService.getTasks(filters),
        staleTime: 1000 * 30, // 30 detik
    });
}

export function useTaskStats() {
    return useQuery({
        queryKey: scheduleKeys.stats(),
        queryFn: scheduleService.getStats,
        staleTime: 1000 * 30,
    });
}

export function useCreateTask() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: TaskPayload) => scheduleService.createTask(payload),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: scheduleKeys.tasks() });
            qc.invalidateQueries({ queryKey: scheduleKeys.stats() });
        },
    });
}

export function useUpdateTask() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({
            id,
            payload,
        }: {
            id: string;
            payload: Partial<TaskPayload>;
        }) => scheduleService.updateTask(id, payload),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: scheduleKeys.tasks() });
            qc.invalidateQueries({ queryKey: scheduleKeys.stats() });
        },
    });
}

export function useDeleteTask() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => scheduleService.deleteTask(id),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: scheduleKeys.tasks() });
            qc.invalidateQueries({ queryKey: scheduleKeys.stats() });
        },
    });
}

// ========================
// SUBTASKS
// ========================

export function useCreateSubtask() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ taskId, title }: { taskId: string; title: string }) =>
            scheduleService.createSubtask(taskId, { title }),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: scheduleKeys.tasks() });
            qc.invalidateQueries({ queryKey: scheduleKeys.stats() });
        },
    });
}

export function useToggleSubtask() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({
            taskId,
            subtaskId,
            is_completed,
        }: {
            taskId: string;
            subtaskId: string;
            is_completed: boolean;
        }) => scheduleService.toggleSubtask(taskId, subtaskId, is_completed),
        onMutate: async ({ taskId, subtaskId, is_completed }) => {
            await qc.cancelQueries({ queryKey: scheduleKeys.tasks() });

            const previousQueries = qc.getQueriesData<any[]>({
                queryKey: scheduleKeys.tasks(),
            });

            qc.setQueriesData<any[]>(
                { queryKey: scheduleKeys.tasks() },
                (oldTasks) => {
                    if (!Array.isArray(oldTasks)) return oldTasks;
                    return oldTasks.map((task) => {
                        if (task.id !== taskId || !Array.isArray(task.subtasks))
                            return task;
                        return {
                            ...task,
                            subtasks: task.subtasks.map((sub: any) =>
                                sub.id === subtaskId
                                    ? { ...sub, is_completed }
                                    : sub,
                            ),
                        };
                    });
                },
            );

            return { previousQueries };
        },
        onError: (_err, _vars, context) => {
            context?.previousQueries?.forEach(([key, data]) => {
                qc.setQueryData(key, data);
            });
        },
        onSettled: () => {
            qc.invalidateQueries({ queryKey: scheduleKeys.tasks() });
            qc.invalidateQueries({ queryKey: scheduleKeys.stats() });
        },
    });
}

export function useDeleteSubtask() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({
            taskId,
            subtaskId,
        }: {
            taskId: string;
            subtaskId: string;
        }) => scheduleService.deleteSubtask(taskId, subtaskId),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: scheduleKeys.tasks() });
            qc.invalidateQueries({ queryKey: scheduleKeys.stats() });
        },
    });
}