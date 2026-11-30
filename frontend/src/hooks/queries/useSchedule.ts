import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { scheduleService, type CategoryPayload, type TaskPayload } from "../../services/scheduleService";
import type { ScheduleFilters } from "../../types/schedule.types";


export function useScheduleCategories() {
  return useQuery({
    queryKey: ["schedule-categories"],
    queryFn: scheduleService.getCategories,
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CategoryPayload) =>
      scheduleService.createCategory(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["schedule-categories"] });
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
      qc.invalidateQueries({ queryKey: ["schedule-categories"] });
      qc.invalidateQueries({ queryKey: ["schedule-tasks"] });
    },
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => scheduleService.deleteCategory(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["schedule-categories"] });
      qc.invalidateQueries({ queryKey: ["schedule-tasks"] });
    },
  });
}

export function useScheduleTasks(filters?: ScheduleFilters) {
  return useQuery({
    queryKey: ["schedule-tasks", filters],
    queryFn: () => scheduleService.getTasks(filters),
  });
}

export function useTaskStats() {
  return useQuery({
    queryKey: ["schedule-stats"],
    queryFn: scheduleService.getStats,
  });
}

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: TaskPayload) => scheduleService.createTask(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["schedule-tasks"] });
      qc.invalidateQueries({ queryKey: ["schedule-stats"] });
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
      qc.invalidateQueries({ queryKey: ["schedule-tasks"] });
      qc.invalidateQueries({ queryKey: ["schedule-stats"] });
    },
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => scheduleService.deleteTask(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["schedule-tasks"] });
      qc.invalidateQueries({ queryKey: ["schedule-stats"] });
    },
  });
}

export function useCreateSubtask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, title }: { taskId: string; title: string }) =>
      scheduleService.createSubtask(taskId, { title }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["schedule-tasks"] });
      qc.invalidateQueries({ queryKey: ["schedule-stats"] });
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["schedule-tasks"] });
      qc.invalidateQueries({ queryKey: ["schedule-stats"] });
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
      qc.invalidateQueries({ queryKey: ["schedule-tasks"] });
      qc.invalidateQueries({ queryKey: ["schedule-stats"] });
    },
  });
}