from typing import Optional
from datetime import date
from sqlmodel import SQLModel, Field


class SeguridadChecklist(SQLModel, table=True):
    __tablename__ = "seguridad_checklist"  # type: ignore

    id_checklist: Optional[int] = Field(default=None, primary_key=True)
    id_proyecto: int = Field(foreign_key="proyecto.id_proyecto")
    fecha: date = Field(default_factory=date.today)

    # Checklist items
    casco_epp: bool = Field(default=False)
    senalizacion: bool = Field(default=False)
    herramientas_revisadas: bool = Field(default=False)
    orden_limpieza: bool = Field(default=False)
    revision_electrica: bool = Field(default=False)
    revision_andamios: bool = Field(default=False)

    observaciones: Optional[str] = None
    responsable: Optional[str] = None
