from crud.factory import crear_crud_router

from models import Empleados, Planillas, RegistroHorasExtras


empleados_router = crear_crud_router(
    modelo=Empleados,
    prefix="/empleados",
    tags=["Empleados - Empleados"],
    campos_pk=("id_empleados",),
)

planillas_router = crear_crud_router(
    modelo=Planillas,
    prefix="/planillas",
    tags=["Empleados - Planillas"],
    campos_pk=("id_planillas",),
)

horas_extras_router = crear_crud_router(
    modelo=RegistroHorasExtras,
    prefix="/horas-extras",
    tags=["Empleados - Horas Extras"],
    campos_pk=("id_registro",),
)


routers = [
    empleados_router,
    planillas_router,
    horas_extras_router,
]