"""Dashboard overview and memory management for authenticated users."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, status

from database import get_db
from models import DailyMemoryCount, DashboardOverviewResponse, MemoryItemResponse


def get_dashboard_overview(owner_id: str) -> DashboardOverviewResponse:
    """Return memory counts, 7-day ingestion trend, key counts, and recent memories."""
    with get_db() as conn:
        mem_count_row = conn.execute(
            "SELECT COUNT(*) AS count FROM zero_context_memories WHERE owner_id = %s",
            (owner_id,),
        ).fetchone()

        key_counts_row = conn.execute(
            """
            SELECT
                COUNT(*) FILTER (WHERE revoked = FALSE) AS active_keys,
                COUNT(*) FILTER (WHERE revoked = TRUE) AS revoked_keys
            FROM api_keys
            WHERE user_id = %s
            """,
            (owner_id,),
        ).fetchone()

        daily_rows = conn.execute(
            """
            SELECT TO_CHAR(DATE(created_at AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS day,
                   COUNT(*) AS count
            FROM zero_context_memories
            WHERE owner_id = %s
              AND created_at >= (NOW() AT TIME ZONE 'UTC') - INTERVAL '6 days'
            GROUP BY day
            ORDER BY day ASC
            """,
            (owner_id,),
        ).fetchall()

        recent_rows = conn.execute(
            """
            SELECT id, text, user_id, session_id, metadata, created_at, updated_at
            FROM zero_context_memories
            WHERE owner_id = %s
            ORDER BY created_at DESC
            LIMIT 20
            """,
            (owner_id,),
        ).fetchall()

    day_map = {row["day"]: int(row["count"]) for row in daily_rows}
    today = datetime.now(timezone.utc).date()
    memories_by_day = []
    for offset in range(6, -1, -1):
        d = (today - timedelta(days=offset)).isoformat()
        memories_by_day.append(DailyMemoryCount(date=d, count=day_map.get(d, 0)))

    recent_memories = [
        MemoryItemResponse(
            id=row["id"],
            text=row["text"],
            user_id=row["user_id"],
            session_id=row["session_id"],
            metadata=row["metadata"] or {},
            created_at=row["created_at"],
            updated_at=row["updated_at"],
        )
        for row in recent_rows
    ]

    return DashboardOverviewResponse(
        total_memories=int(mem_count_row["count"]) if mem_count_row else 0,
        active_keys=int(key_counts_row["active_keys"]) if key_counts_row else 0,
        revoked_keys=int(key_counts_row["revoked_keys"]) if key_counts_row else 0,
        memories_by_day=memories_by_day,
        recent_memories=recent_memories,
    )


def delete_dashboard_memory(owner_id: str, memory_id: str) -> None:
    """Delete a memory owned by the authenticated dashboard user."""
    with get_db() as conn:
        row = conn.execute(
            """
            DELETE FROM zero_context_memories
            WHERE id = %s AND owner_id = %s
            RETURNING id
            """,
            (memory_id, owner_id),
        ).fetchone()
        conn.commit()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Memory not found.",
        )
