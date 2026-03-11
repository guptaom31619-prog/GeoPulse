from __future__ import annotations

import uuid

from sqlalchemy import DateTime, Float, String, func
from sqlalchemy.dialects.postgresql import JSON, UUID
from sqlalchemy.orm import Mapped, mapped_column

from models.database import Base


class TensionIndex(Base):
    __tablename__ = "tension_indices"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=func.gen_random_uuid(),
    )
    region: Mapped[str] = mapped_column(String(100), nullable=False)
    score: Mapped[float] = mapped_column(Float, nullable=False)
    previous_score: Mapped[float | None] = mapped_column(Float)
    change_percentage: Mapped[float | None] = mapped_column(Float)
    contributing_factors: Mapped[list | None] = mapped_column(JSON)
    calculated_at: Mapped[str] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    period: Mapped[str | None] = mapped_column(String(50))

    def __repr__(self) -> str:
        return f"<TensionIndex(region='{self.region}', score={self.score})>"
