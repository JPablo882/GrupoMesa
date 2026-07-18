from typing import Optional
from datetime import date
from sqlmodel import SQLModel, Field


class RegistroHorasExtras(SQLModel, table=True):
    __tablename__ = "registro_horas_extras"  # type: ignore

    id_registro: Optional[int] = Field(default=None, primary_key=True)
    id_proyecto: int = Field(foreign_key="proyecto.id_proyecto")
    id_empleado: int = Field(foreign_key="empleados.id_empleados")
    fecha: date = Field(default_factory=date.today)
    horas_extras: int = Field(default=0)
    justificacion: str
    fecha_registro: date = Field(default_factory=date.today)
