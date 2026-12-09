from datetime import datetime
from typing import List, Literal, Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from app.models.schedule import TaskStatus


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


# --- Repeat ---
class RepeatRule(BaseModel):
    frequency: Literal["daily", "weekly", "custom"]
    # Hanya untuk "custom": 0 = Senin ... 6 = Minggu
    days_of_week: List[int] = []
    # Total jadwal yang dibuat, termasuk yang pertama
    occurrences: int = Field(default=7, ge=2, le=120)
    # Offset zona waktu pengguna (menit), agar hari dihitung sesuai waktu lokal
    tz_offset_minutes: int = Field(default=0, ge=-840, le=840)

    @field_validator("days_of_week")
    @classmethod
    def _valid_days(cls, v: List[int]) -> List[int]:
        if any(d < 0 or d > 6 for d in v):
            raise ValueError("days_of_week harus berisi angka 0-6")
        return sorted(set(v))

    @model_validator(mode="after")
    def _custom_needs_days(self):
        if self.frequency == "custom" and not self.days_of_week:
            raise ValueError("Pilih minimal satu hari untuk pengulangan custom")
        return self


# --- Task ---
class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    category_id: Optional[UUID] = None
    status: TaskStatus = TaskStatus.todo
    labels: List[str] = []
    start_time: datetime
    end_time: datetime


class TaskCreate(TaskBase):
    subtasks: List[SubtaskCreate] = []
    repeat: Optional[RepeatRule] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[UUID] = None
    status: Optional[TaskStatus] = None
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