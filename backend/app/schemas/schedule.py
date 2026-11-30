from datetime import datetime
from typing import List, Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict
from app.models.schedule import TaskStatusEnum


# --- Category ---
class CategoryBase(BaseModel):
    name: str
    color: str = "#6366F1"


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    color: Optional[str] = None


class CategoryResponse(CategoryBase):
    id: UUID

    model_config = ConfigDict(from_attributes=True)


# --- Subtask ---
class SubtaskBase(BaseModel):
    title: str
    is_completed: bool = False


class SubtaskCreate(SubtaskBase):
    pass


class SubtaskResponse(SubtaskBase):
    id: UUID

    model_config = ConfigDict(from_attributes=True)


# --- Task ---
class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    status: TaskStatusEnum = TaskStatusEnum.todo
    category_id: Optional[UUID] = None
    labels: List[str] = []
    start_time: datetime
    end_time: datetime


class TaskCreate(TaskBase):
    subtasks: List[SubtaskCreate] = []


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[UUID] = None
    status: Optional[str] = None
    labels: Optional[List[str]] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    subtasks: Optional[List[SubtaskCreate]] = None


class TaskResponse(TaskBase):
    id: UUID
    category: Optional[CategoryResponse] = None
    subtasks: List[SubtaskResponse] = []
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TaskStatsResponse(BaseModel):
    total: int
    todo: int
    in_progress: int
    completed: int