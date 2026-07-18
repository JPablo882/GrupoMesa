import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api';

@Component({
  selector: 'app-seguridad-calidad',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './seguridad-calidad.html',
  styleUrl: './seguridad-calidad.scss'
})
export class SeguridadCalidadComponent implements OnInit {
  tabActiva: 'checklist' | 'entregas' | 'incidencias' = 'checklist';

  // Datos del backend
  proyectos: any[] = [];
  empleados: any[] = [];
  checklists: any[] = [];
  entregas: any[] = [];
  incidencias: any[] = [];

  // Modelos para formularios
  nuevaIncidencia = {
    id_proyecto: '',
    id_empleado_afectado: '',
    fecha: new Date().toISOString().substring(0, 10),
    titulo: '',
    descripcion: '',
    gravedad: 'Media',
    estado: 'Abierto',
    gasto_medico: 0,
    resolucion: '',
    fecha_resolucion: null
  };

  // Modelos para formularios
  nuevoChecklist = {
    id_proyecto: '',
    fecha: new Date().toISOString().substring(0, 10),
    casco_epp: false,
    senalizacion: false,
    herramientas_revisadas: false,
    orden_limpieza: false,
    revision_electrica: false,
    revision_andamios: false,
    observaciones: '',
    responsable: ''
  };

  nuevaEntrega = {
    id_proyecto: '',
    id_empleado: '',
    tipo_entrega: 'Casco/EPP',
    item_entregado: '',
    cantidad: 1,
    fecha_entrega: new Date().toISOString().substring(0, 10),
    fecha_devolucion: null,
    estado_entrega: 'Entregado',
    detalles: ''
  };

  constructor(
    private api: ApiService,
    private cd: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarDatosIniciales();
  }

  cargarDatosIniciales(): void {
    // Cargar Proyectos
    this.api.obtenerProyectos().subscribe({
      next: (resp: any) => {
        this.proyectos = resp;
        this.cd.detectChanges();
      },
      error: (err) => console.error('Error al cargar proyectos:', err)
    });

    // Cargar Empleados
    this.api.obtenerEmpleados().subscribe({
      next: (resp: any) => {
        this.empleados = resp;
        this.cd.detectChanges();
      },
      error: (err) => console.error('Error al cargar empleados:', err)
    });

    // Cargar Checklists
    this.cargarChecklists();

    // Cargar Entregas
    this.cargarEntregas();

    // Cargar Incidencias
    this.cargarIncidencias();
  }

  cargarChecklists(): void {
    this.api.obtenerSeguridadChecklists().subscribe({
      next: (resp: any) => {
        this.checklists = resp.reverse(); // Ordenar del más nuevo al más antiguo
        this.cd.detectChanges();
      },
      error: (err) => console.error('Error al cargar checklists:', err)
    });
  }

  cargarEntregas(): void {
    this.api.obtenerEquipamientoEntregas().subscribe({
      next: (resp: any) => {
        this.entregas = resp.reverse();
        this.cd.detectChanges();
      },
      error: (err) => console.error('Error al cargar entregas:', err)
    });
  }

  // ===== ACCIONES CHECKLIST =====
  crearChecklist(): void {
    if (!this.nuevoChecklist.id_proyecto) {
      alert('Debe seleccionar un proyecto.');
      return;
    }
    if (!this.nuevoChecklist.responsable.trim()) {
      alert('Debe especificar un responsable.');
      return;
    }

    const payload = {
      ...this.nuevoChecklist,
      id_proyecto: Number(this.nuevoChecklist.id_proyecto)
    };

    this.api.crearSeguridadChecklist(payload).subscribe({
      next: () => {
        alert('Checklist registrado exitosamente.');
        this.resetChecklistForm();
        this.cargarChecklists();
      },
      error: (err) => {
        console.error('Error al crear checklist:', err);
        alert('Error al registrar el checklist. Verifique los datos.');
      }
    });
  }

  eliminarChecklist(id: number): void {
    if (!confirm('¿Desea eliminar este registro de checklist?')) return;

    this.api.eliminarSeguridadChecklist(id).subscribe({
      next: () => {
        alert('Registro eliminado.');
        this.cargarChecklists();
      },
      error: (err) => console.error('Error al eliminar checklist:', err)
    });
  }

  resetChecklistForm(): void {
    this.nuevoChecklist = {
      id_proyecto: '',
      fecha: new Date().toISOString().substring(0, 10),
      casco_epp: false,
      senalizacion: false,
      herramientas_revisadas: false,
      orden_limpieza: false,
      revision_electrica: false,
      revision_andamios: false,
      observaciones: '',
      responsable: ''
    };
  }

  // ===== ACCIONES ENTREGAS =====
  crearEntrega(): void {
    if (!this.nuevaEntrega.id_proyecto) {
      alert('Debe seleccionar un proyecto.');
      return;
    }
    if (!this.nuevaEntrega.id_empleado) {
      alert('Debe seleccionar un empleado.');
      return;
    }
    if (!this.nuevaEntrega.item_entregado.trim()) {
      alert('Debe especificar el ítem o equipamiento entregado.');
      return;
    }
    if (this.nuevaEntrega.cantidad <= 0) {
      alert('La cantidad debe ser mayor a 0.');
      return;
    }

    const payload = {
      ...this.nuevaEntrega,
      id_proyecto: Number(this.nuevaEntrega.id_proyecto),
      id_empleado: Number(this.nuevaEntrega.id_empleado)
    };

    this.api.crearEquipamientoEntrega(payload).subscribe({
      next: () => {
        alert('Entrega de equipamiento registrada.');
        this.resetEntregaForm();
        this.cargarEntregas();
      },
      error: (err) => {
        console.error('Error al registrar entrega:', err);
        alert('Error al registrar la entrega. Verifique los datos.');
      }
    });
  }

  devolverEquipo(entrega: any): void {
    const confirmar = confirm(`¿Confirmar la devolución de: "${entrega.item_entregado}"?`);
    if (!confirmar) return;

    const payload = {
      ...entrega,
      estado_entrega: 'Devuelto',
      fecha_devolucion: new Date().toISOString().substring(0, 10)
    };

    this.api.actualizarEquipamientoEntrega(entrega.id_entrega, payload).subscribe({
      next: () => {
        alert('Devolución registrada exitosamente.');
        this.cargarEntregas();
      },
      error: (err) => console.error('Error al registrar devolución:', err)
    });
  }

  eliminarEntrega(id: number): void {
    if (!confirm('¿Desea eliminar este registro de entrega?')) return;

    this.api.eliminarEquipamientoEntrega(id).subscribe({
      next: () => {
        alert('Registro eliminado.');
        this.cargarEntregas();
      },
      error: (err) => console.error('Error al eliminar entrega:', err)
    });
  }

  resetEntregaForm(): void {
    this.nuevaEntrega = {
      id_proyecto: '',
      id_empleado: '',
      tipo_entrega: 'Casco/EPP',
      item_entregado: '',
      cantidad: 1,
      fecha_entrega: new Date().toISOString().substring(0, 10),
      fecha_devolucion: null,
      estado_entrega: 'Entregado',
      detalles: ''
    };
  }

  // ===== UTILS PARA LA VISTA =====
  obtenerNombreProyecto(id: number): string {
    const p = this.proyectos.find(x => x.id_proyecto === id);
    return p ? p.nombre : `Proyecto #${id}`;
  }

  obtenerNombreEmpleado(id: number): string {
    const e = this.empleados.find(x => x.id_empleados === id);
    return e ? `${e.nombre} (${e.cargo})` : `Empleado #${id}`;
  }

  // ===== ACCIONES INCIDENCIAS =====
  cargarIncidencias(): void {
    this.api.obtenerIncidencias().subscribe({
      next: (resp: any) => {
        this.incidencias = resp || [];
        this.cd.detectChanges();
      },
      error: (err) => console.error('Error al cargar incidencias:', err)
    });
  }

  crearIncidencia(): void {
    if (!this.nuevaIncidencia.id_proyecto) {
      alert('Debe seleccionar un proyecto.');
      return;
    }
    if (!this.nuevaIncidencia.titulo.trim()) {
      alert('Debe especificar un título para la incidencia.');
      return;
    }
    if (!this.nuevaIncidencia.descripcion.trim()) {
      alert('Debe detallar la descripción de la incidencia.');
      return;
    }

    const payload = {
      ...this.nuevaIncidencia,
      id_proyecto: Number(this.nuevaIncidencia.id_proyecto),
      id_empleado_afectado: this.nuevaIncidencia.id_empleado_afectado ? Number(this.nuevaIncidencia.id_empleado_afectado) : null,
      gasto_medico: Number(this.nuevaIncidencia.gasto_medico)
    };

    this.api.crearIncidencia(payload).subscribe({
      next: () => {
        alert('Incidencia registrada exitosamente.');
        this.resetIncidenciaForm();
        this.cargarIncidencias();
      },
      error: (err) => {
        console.error('Error al registrar incidencia:', err);
        alert('Error al registrar la incidencia.');
      }
    });
  }

  resolverIncidencia(inc: any): void {
    const resolucionText = prompt('Ingrese el detalle de cómo se resolvió esta incidencia:');
    if (resolucionText === null) return; // Cancelado

    const payload = {
      ...inc,
      estado: 'Resuelto',
      resolucion: resolucionText,
      fecha_resolucion: new Date().toISOString().substring(0, 10)
    };

    this.api.actualizarIncidencia(inc.id_incidencia, payload).subscribe({
      next: () => {
        alert('Incidencia marcada como resuelta.');
        this.cargarIncidencias();
      },
      error: (err) => console.error('Error al resolver incidencia:', err)
    });
  }

  eliminarIncidencia(id: number): void {
    if (!confirm('¿Desea eliminar este registro de incidencia?')) return;

    this.api.eliminarIncidencia(id).subscribe({
      next: () => {
        alert('Incidencia eliminada.');
        this.cargarIncidencias();
      },
      error: (err) => console.error('Error al eliminar incidencia:', err)
    });
  }

  resetIncidenciaForm(): void {
    this.nuevaIncidencia = {
      id_proyecto: '',
      id_empleado_afectado: '',
      fecha: new Date().toISOString().substring(0, 10),
      titulo: '',
      descripcion: '',
      gravedad: 'Media',
      estado: 'Abierto',
      gasto_medico: 0.00,
      resolucion: '',
      fecha_resolucion: null
    };
  }

  obtenerNombreEmpleadoSimple(id: any): string {
    if (!id) return '';
    const e = this.empleados.find(x => x.id_empleados == id);
    return e ? e.nombre : '';
  }
}
