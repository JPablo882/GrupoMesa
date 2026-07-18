from crud.factory import crear_crud_router
from models import SeguridadChecklist, EquipamientoEntrega, IncidenciaObra

seguridad_checklist_router = crear_crud_router(
    modelo=SeguridadChecklist,
    prefix="/seguridad-checklists",
    tags=["Seguridad - Checklists"],
    campos_pk=("id_checklist",),
)

equipamiento_entrega_router = crear_crud_router(
    modelo=EquipamientoEntrega,
    prefix="/equipamiento-entregas",
    tags=["Seguridad - Entregas"],
    campos_pk=("id_entrega",),
)

incidencia_router = crear_crud_router(
    modelo=IncidenciaObra,
    prefix="/incidencias",
    tags=["Seguridad - Incidencias"],
    campos_pk=("id_incidencia",),
)

routers = [
    seguridad_checklist_router,
    equipamiento_entrega_router,
    incidencia_router,
]
