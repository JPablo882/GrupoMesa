from typing import Optional
from datetime import date
from sqlmodel import SQLModel, Field


class EquipamientoEntrega(SQLModel, table=True):
    __tablename__ = "equipamiento_entrega"  # type: ignore

    id_entrega: Optional[int] = Field(default=None, primary_key=True)
    id_proyecto: int = Field(foreign_key="proyecto.id_proyecto")
    id_empleado: int = Field(foreign_key="empleados.id_empleados")

    tipo_entrega: str  # "Maquinaria", "Casco/EPP", "Herramientas"
    item_entregado: str  # e.g., "Casco + Lentes de Seguridad", "Excavadora CAT 320", "Pala"
    cantidad: int = Field(default=1)

    fecha_entrega: date = Field(default_factory=date.today)
    fecha_devolucion: Optional[date] = None
    estado_entrega: str = Field(default="Entregado")  # "Entregado", "Devuelto", "En uso"
    detalles: Optional[str] = None
