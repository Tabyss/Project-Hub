from datetime import datetime, timedelta
from typing import List, Optional, Tuple
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.schedule import ScheduleCategory, ScheduleTask, TaskSubtask, TaskStatus
from app.schemas.schedule import (
    CategoryCreate,
    CategoryUpdate,
    CategoryResponse,
    RepeatRule,
    SubtaskCreate,
    TaskCreate,
    TaskUpdate,
    TaskResponse,
    TaskStatsResponse,
)

router = APIRouter()


def build_occurrences(
    start: datetime, end: datetime, rule: Optional[RepeatRule]
) -> List[Tuple[datetime, datetime]]:
    """Hasilkan daftar (start, end) sesuai aturan repeat. Tanpa rule -> satu jadwal."""
    if rule is None:
        return [(start, end)]

    duration = end - start
    # Hitung hari berdasarkan waktu lokal pengguna, bukan UTC
    local_start = start + timedelta(minutes=rule.tz_offset_minutes)

    result: List[Tuple[datetime, datetime]] = []
    for offset_days in range(0, 730):  # batas pengaman 2 tahun
        if len(result) >= rule.occurrences:
            break

        local_day = local_start + timedelta(days=offset_days)
        if rule.frequency == "daily":
            match = True
        elif rule.frequency == "weekly":
            match = offset_days % 7 == 0
        else:  # custom
            match = local_day.weekday() in rule.days_of_week

        if match:
            s = start + timedelta(days=offset_days)
            result.append((s, s + duration))

    return result


# ================= CATEGORIES =================
@router.get("/categories", response_model=List[CategoryResponse])
async def list_categories(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ScheduleCategory)
        .where(ScheduleCategory.user_id == current_user.id)
        .order_by(ScheduleCategory.created_at.asc())
    )
    return result.scalars().all()


@router.post("/categories", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
async def create_category(
    payload: CategoryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cat = ScheduleCategory(**payload.model_dump(), user_id=current_user.id)
    db.add(cat)
    await db.commit()
    await db.refresh(cat)
    return cat


@router.put("/categories/{category_id}", response_model=CategoryResponse)
async def update_category(
    category_id: UUID,
    payload: CategoryUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ScheduleCategory).where(
            ScheduleCategory.id == category_id,
            ScheduleCategory.user_id == current_user.id,
        )
    )
    cat = result.scalar_one_or_none()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")

    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(cat, k, v)

    await db.commit()
    await db.refresh(cat)
    return cat


# ================= STATS & TASKS =================
@router.get("/stats", response_model=TaskStatsResponse)
async def get_task_stats(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ScheduleTask.status).where(ScheduleTask.user_id == current_user.id)
    )
    statuses = result.scalars().all()

    return TaskStatsResponse(
        total=len(statuses),
        todo=sum(1 for s in statuses if s == TaskStatus.todo),
        in_progress=sum(1 for s in statuses if s == TaskStatus.in_progress),
        completed=sum(1 for s in statuses if s == TaskStatus.completed),
    )


@router.get("/tasks", response_model=List[TaskResponse])
async def list_tasks(
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    category_id: Optional[UUID] = Query(None),
    status_filter: Optional[TaskStatus] = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = (
        select(ScheduleTask)
        .options(
            selectinload(ScheduleTask.category),
            selectinload(ScheduleTask.subtasks),
        )
        .where(ScheduleTask.user_id == current_user.id)
    )

    if start_date:
        query = query.where(ScheduleTask.end_time >= start_date)
    if end_date:
        query = query.where(ScheduleTask.start_time <= end_date)
    if category_id:
        query = query.where(ScheduleTask.category_id == category_id)
    if status_filter:
        query = query.where(ScheduleTask.status == status_filter)

    query = query.order_by(ScheduleTask.start_time.asc())
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/tasks", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def create_task(
    payload: TaskCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.end_time <= payload.start_time:
        raise HTTPException(status_code=422, detail="end_time must be after start_time")

    data = payload.model_dump(exclude={"subtasks", "repeat"})
    occurrences = build_occurrences(payload.start_time, payload.end_time, payload.repeat)

    created: List[ScheduleTask] = []
    for s, e in occurrences:
        task = ScheduleTask(
            **{**data, "start_time": s, "end_time": e}, user_id=current_user.id
        )
        # Setiap jadwal hasil repeat mendapat checklist sendiri (fresh, belum selesai)
        for sub in payload.subtasks:
            task.subtasks.append(TaskSubtask(**sub.model_dump()))
        db.add(task)
        created.append(task)

    await db.flush()
    first_id = created[0].id
    await db.commit()

    result = await db.execute(
        select(ScheduleTask)
        .options(selectinload(ScheduleTask.category), selectinload(ScheduleTask.subtasks))
        .where(ScheduleTask.id == first_id)
    )
    return result.scalar_one()


@router.put("/tasks/{task_id}", response_model=TaskResponse)
async def update_task(
    task_id: UUID,
    payload: TaskUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ScheduleTask)
        .options(selectinload(ScheduleTask.category), selectinload(ScheduleTask.subtasks))
        .where(ScheduleTask.id == task_id, ScheduleTask.user_id == current_user.id)
    )
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    update_data = payload.model_dump(exclude_unset=True, exclude={"subtasks"})
    for k, v in update_data.items():
        setattr(task, k, v)

    if payload.subtasks is not None:
        task.subtasks.clear()
        for sub in payload.subtasks:
            task.subtasks.append(TaskSubtask(**sub.model_dump()))

    await db.commit()

    refreshed = await db.execute(
        select(ScheduleTask)
        .options(selectinload(ScheduleTask.category), selectinload(ScheduleTask.subtasks))
        .where(ScheduleTask.id == task.id)
    )
    return refreshed.scalar_one()


@router.delete("/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ScheduleTask).where(
            ScheduleTask.id == task_id, ScheduleTask.user_id == current_user.id
        )
    )
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    await db.delete(task)
    await db.commit()
    return None


# ================= SUBTASKS / CHECKLIST =================
@router.post("/tasks/{task_id}/subtasks", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def create_subtask(
    task_id: UUID,
    payload: SubtaskCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ScheduleTask).where(
            ScheduleTask.id == task_id, ScheduleTask.user_id == current_user.id
        )
    )
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    sub = TaskSubtask(task_id=task.id, **payload.model_dump())
    db.add(sub)
    await db.commit()

    task_res = await db.execute(
        select(ScheduleTask)
        .options(selectinload(ScheduleTask.category), selectinload(ScheduleTask.subtasks))
        .where(ScheduleTask.id == task.id)
    )
    return task_res.scalar_one()


@router.patch("/subtasks/{subtask_id}/toggle", response_model=TaskResponse)
async def toggle_subtask(
    subtask_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(TaskSubtask)
        .join(ScheduleTask)
        .where(TaskSubtask.id == subtask_id, ScheduleTask.user_id == current_user.id)
    )
    sub = result.scalar_one_or_none()
    if not sub:
        raise HTTPException(status_code=404, detail="Subtask not found")

    sub.is_completed = not sub.is_completed
    await db.commit()

    task_res = await db.execute(
        select(ScheduleTask)
        .options(selectinload(ScheduleTask.category), selectinload(ScheduleTask.subtasks))
        .where(ScheduleTask.id == sub.task_id)
    )
    return task_res.scalar_one()


@router.delete("/tasks/{task_id}/subtasks/{subtask_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_subtask(
    task_id: UUID,
    subtask_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(TaskSubtask)
        .join(ScheduleTask)
        .where(
            TaskSubtask.id == subtask_id,
            TaskSubtask.task_id == task_id,
            ScheduleTask.user_id == current_user.id,
        )
    )
    sub = result.scalar_one_or_none()
    if not sub:
        raise HTTPException(status_code=404, detail="Subtask not found")

    await db.delete(sub)
    await db.commit()
    return None