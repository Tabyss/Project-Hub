import { create } from "zustand";

export interface ProjectFilterState {
  category: string;
  tool: string;
  visibility: string;
  is_favorite: string;
}

export interface ScheduleFilterState {
  selectedDate: string;
  categoryId: string;
  status: string;
}

export interface WorkspaceState {
  // Project Filters
  projectFilters: ProjectFilterState;
  setProjectFilter: <K extends keyof ProjectFilterState>(
    key: K,
    value: ProjectFilterState[K]
  ) => void;
  resetProjectFilters: () => void;

  // Schedule Filters
  scheduleFilters: ScheduleFilterState;
  setScheduleFilters: (filters: Partial<ScheduleFilterState>) => void;
  resetScheduleFilters: () => void;

  // Bookmark Filters & Categories
  selectedBookmarkCategoryId: string;
  selectedBookmarkType: "" | "web" | "book";
  setSelectedBookmarkCategoryId: (id: string) => void;
  setSelectedBookmarkType: (type: "" | "web" | "book") => void;

  // Global Trigger Modal
  activeQuickModal:
    | null
    | "create-note"
    | "create-folder"
    | "create-bookmark"
    | "create-bookmark-category"
    | "create-task"
    | "create-schedule-category";
  triggerQuickModal: (modal: WorkspaceState["activeQuickModal"]) => void;

  // Mobile Secondary Sidebar Drawer State
  isMobileDrawerOpen: boolean;
  setMobileDrawerOpen: (open: boolean) => void;
}

const DEFAULT_PROJECT_FILTERS: ProjectFilterState = {
  category: "",
  tool: "",
  visibility: "",
  is_favorite: "",
};

const getDefaultScheduleFilters = (): ScheduleFilterState => ({
  selectedDate: new Date().toISOString(),
  categoryId: "",
  status: "",
});

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  projectFilters: DEFAULT_PROJECT_FILTERS,
  setProjectFilter: (key, value) =>
    set((state) => ({
      projectFilters: { ...state.projectFilters, [key]: value },
    })),
  resetProjectFilters: () => set({ projectFilters: DEFAULT_PROJECT_FILTERS }),

  scheduleFilters: getDefaultScheduleFilters(),
  setScheduleFilters: (filters) =>
    set((state) => ({
      scheduleFilters: { ...state.scheduleFilters, ...filters },
    })),
  resetScheduleFilters: () =>
    set({ scheduleFilters: getDefaultScheduleFilters() }),

  selectedBookmarkCategoryId: "",
  selectedBookmarkType: "",
  setSelectedBookmarkCategoryId: (id) =>
    set({ selectedBookmarkCategoryId: id }),
  setSelectedBookmarkType: (type) => set({ selectedBookmarkType: type }),

  activeQuickModal: null,
  triggerQuickModal: (modal) => set({ activeQuickModal: modal }),

  isMobileDrawerOpen: false,
  setMobileDrawerOpen: (open) => set({ isMobileDrawerOpen: open }),
}));