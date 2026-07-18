import os
import re
import json
from datetime import date
from decimal import Decimal
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from pydantic import BaseModel
from sqlmodel import Session, select
from google import genai
from google.genai import types

from database_empresa import get_session_empresa
from models import (
    Proyecto,
    Material,
    Proveedor,
    Compra,
    DetalleCompra,
    MovimientoFinanciero
)

router = APIRouter(
    prefix="/ia/compras",
    tags=["IA - Facturación y Compras"]
)

# ============================================================
# MODELOS DE REQUEST / RESPONSE
# ============================================================

class DetalleFacturaExtraido(BaseModel):
    material: str
    cantidad: int
    precio: Decimal
    id_material_sugerido: Optional[int] = None
    nombre_material_sugerido: Optional[str] = None

class FacturaExtraidaResponse(BaseModel):
    proveedor: str
    nit: Optional[str] = ""
    id_proveedor_sugerido: Optional[int] = None
    fecha: date
    total: Decimal
    detalles: List[DetalleFacturaExtraido]

class RegistrarDetalleCompraIa(BaseModel):
    id_material: Optional[int] = None
    nombre_material_nuevo: Optional[str] = None
    precio_nuevo: Optional[Decimal] = None
    cantidad: int
    precio: Decimal

class RegistrarCompraIaRequest(BaseModel):
    id_proyecto: int
    id_proveedor: Optional[int] = None
    nombre_proveedor_nuevo: Optional[str] = None
    fecha: date
    total: Decimal
    detalles: List[RegistrarDetalleCompraIa]


# ============================================================
# ENDPOINTS
# ============================================================

@router.post("/extraer-factura", response_model=FacturaExtraidaResponse)
async def extraer_factura(
    id_proyecto: int = Form(...),
    factura: UploadFile = File(...),
    session: Session = Depends(get_session_empresa)
):
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    modelo = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()

    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="La clave GEMINI_API_KEY no está configurada en el servidor."
        )

    # Validar que el proyecto exista
    proyecto = session.get(Proyecto, id_proyecto)
    if not proyecto:
        raise HTTPException(status_code=404, detail="El proyecto/obra seleccionado no existe.")

    try:
        # Leer bytes de la factura
        factura_bytes = await factura.read()
        mime_type = factura.content_type or "image/jpeg"

        client = genai.Client(api_key=api_key)

        prompt = """
        Analiza la imagen o PDF de esta factura o recibo de compra de materiales de construcción y extrae la información en formato JSON.
        
        Estructura JSON requerida:
        {
            "proveedor": "Nombre del proveedor",
            "nit": "NIT o RUT del proveedor (dejar vacío si no hay)",
            "total": 1250.50,
            "fecha": "YYYY-MM-DD",
            "detalles": [
                {
                    "material": "Nombre del material (ej. cemento, fierro, arena)",
                    "cantidad": 10,
                    "precio": 125.05
                }
            ]
        }
        
        Reglas de la respuesta:
        - "fecha" debe usar el formato YYYY-MM-DD. Si no es legible o no se encuentra en el documento, utiliza la fecha actual del día.
        - "detalles" debe ser una lista de los materiales de construcción comprados.
        - Devuelve ÚNICAMENTE el objeto JSON estructurado. No agregues delimitadores de código markdown (como ```json) ni texto explicativo, solo el JSON directo.
        """

        image_part = types.Part.from_bytes(
            data=factura_bytes,
            mime_type=mime_type
        )

        response = client.models.generate_content(
            model=modelo,
            contents=[prompt, image_part]
        )

        texto_respuesta = (response.text or "").strip()

        # Limpiar posible markdown en la respuesta de Gemini
        match = re.search(r"\{.*\}", texto_respuesta, re.DOTALL)
        if match:
            texto_respuesta = match.group(0)

        datos_factura = json.loads(texto_respuesta)

        # 1. Sugerir Proveedor
        nombre_prov_extraido = datos_factura.get("proveedor", "").strip()
        id_proveedor_sugerido = None
        if nombre_prov_extraido:
            # Búsqueda de proveedor por nombre similar en la BD
            proveedores = session.exec(select(Proveedor)).all()
            for prov in proveedores:
                if nombre_prov_extraido.lower() in prov.nombre.lower() or prov.nombre.lower() in nombre_prov_extraido.lower():
                    id_proveedor_sugerido = prov.id_proveedor
                    break

        # 2. Sugerir Materiales
        materiales_bd = session.exec(select(Material)).all()
        detalles_procesados = []

        for item in datos_factura.get("detalles", []):
            nombre_mat_factura = item.get("material", "").strip()
            id_mat_sugerido = None
            nom_mat_sugerido = None

            if nombre_mat_factura:
                # Buscar coincidencia difusa en el inventario
                for mat in materiales_bd:
                    if nombre_mat_factura.lower() in mat.nombre.lower() or mat.nombre.lower() in nombre_mat_factura.lower():
                        id_mat_sugerido = mat.id_material
                        nom_mat_sugerido = mat.nombre
                        break

            detalles_procesados.append(
                DetalleFacturaExtraido(
                    material=nombre_mat_factura,
                    cantidad=int(item.get("cantidad", 1)),
                    precio=Decimal(str(item.get("precio", 0.0))),
                    id_material_sugerido=id_mat_sugerido,
                    nombre_material_sugerido=nom_mat_sugerido
                )
            )

        # Parsear fecha
        fecha_str = datos_factura.get("fecha", "")
        try:
            fecha_val = date.fromisoformat(fecha_str)
        except Exception:
            fecha_val = date.today()

        return FacturaExtraidaResponse(
            proveedor=nombre_prov_extraido,
            nit=datos_factura.get("nit", ""),
            id_proveedor_sugerido=id_proveedor_sugerido,
            fecha=fecha_val,
            total=Decimal(str(datos_factura.get("total", 0.0))),
            detalles=detalles_procesados
        )

    except json.JSONDecodeError:
        raise HTTPException(
            status_code=422,
            detail=f"La IA no devolvió un JSON válido. Respuesta obtenida: {texto_respuesta}"
        )
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Error al procesar la factura con Gemini Vision: {str(error)}"
        )


@router.post("/confirmar-registro")
def confirmar_registro(
    datos: RegistrarCompraIaRequest,
    session: Session = Depends(get_session_empresa)
):
    try:
        # 1. Resolver Proveedor
        id_proveedor = datos.id_proveedor
        if not id_proveedor and datos.nombre_proveedor_nuevo:
            nuevo_prov = Proveedor(
                nombre=datos.nombre_proveedor_nuevo.strip(),
                contacto="Sin contacto"
            )
            session.add(nuevo_prov)
            session.commit()
            session.refresh(nuevo_prov)
            id_proveedor = nuevo_prov.id_proveedor

        if not id_proveedor:
            raise HTTPException(
                status_code=400,
                detail="Se debe seleccionar un proveedor existente o ingresar el nombre de uno nuevo."
            )

        # 2. Registrar Movimiento Financiero de Egreso para la Obra/Proyecto
        proyecto = session.get(Proyecto, datos.id_proyecto)
        if not proyecto:
            raise HTTPException(status_code=404, detail="El proyecto/obra no existe.")

        movimiento = MovimientoFinanciero(
            id_proyecto=datos.id_proyecto,
            tipo_movimiento="Egreso",
            categoria="Compras",
            monto=datos.total,
            fecha=datos.fecha,
            descripcion=f"Compra de materiales (Factura) para la obra: {proyecto.nombre}"
        )
        session.add(movimiento)
        session.commit()
        session.refresh(movimiento)

        # 3. Registrar Compra
        nueva_compra = Compra(
            id_proveedor=id_proveedor,
            id_movimiento=movimiento.id_movimiento,
            id_usuarios=proyecto.id_usuarios, # Asociada al cliente de la obra
            fecha=datos.fecha,
            total=datos.total,
            estado="Aprobada"
        )
        session.add(nueva_compra)
        session.commit()
        session.refresh(nueva_compra)

        # 4. Procesar Detalles y Actualizar Stock (Auto-Inventario)
        for item in datos.detalles:
            id_material = item.id_material

            # Si es un material nuevo, registrarlo en la BD
            if not id_material and item.nombre_material_nuevo:
                nuevo_mat = Material(
                    nombre=item.nombre_material_nuevo.strip(),
                    precio=item.precio_nuevo or item.precio,
                    stock=0
                )
                session.add(nuevo_mat)
                session.commit()
                session.refresh(nuevo_mat)
                id_material = nuevo_mat.id_material

            if not id_material:
                raise HTTPException(
                    status_code=400,
                    detail=f"Falta definir el material para el ítem con precio {item.precio}."
                )

            # Crear detalle de compra
            detalle_compra = DetalleCompra(
                id_compra=nueva_compra.id_compra,
                id_material=id_material,
                cantidad=item.cantidad,
                precio=item.precio
            )
            session.add(detalle_compra)

            # Incrementar Stock en inventario
            material = session.get(Material, id_material)
            if material:
                material.stock += item.cantidad
                # Opcional: Actualizar el precio de venta sugerido del material si varía
                if item.precio_nuevo:
                    material.precio = item.precio_nuevo
                session.add(material)

        session.commit()

        return {
            "mensaje": "Factura e inventario registrados correctamente.",
            "id_compra": nueva_compra.id_compra,
            "id_movimiento": movimiento.id_movimiento,
            "total": nueva_compra.total
        }

    except HTTPException:
        raise
    except Exception as error:
        session.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Error al registrar la compra en el sistema: {str(error)}"
        )
