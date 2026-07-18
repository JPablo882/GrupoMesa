from typing import Optional
from datetime import date
from decimal import Decimal
from sqlmodel import SQLModel, Field


class IncidenciaObra(SQLModel, table=True):
    __tablename__ = "incidencia_obra"  # type: ignore

    id_incidencia: Optional[int] = Field(default=None, primary_key=True)
    id_proyecto: int = Field(foreign_key="proyecto.id_proyecto")
    id_empleado_afectado: Optional[int] = Field(default=None, foreign_key="empleados.id_empleados")
    fecha: date = Field(default_factory=date.today)
    titulo: str
    descripcion: str
    gravedad: str  # "Baja", "Media", "Alta", "Crítica"
    estado: str = Field(default="Abierto")  # "Abierto", "En Proceso", "Resuelto"
    gasto_medico: Decimal = Field(default=Decimal("0.00"))
    resolucion: Optional[str] = None
    fecha_resolucion: Optional[date] = None
