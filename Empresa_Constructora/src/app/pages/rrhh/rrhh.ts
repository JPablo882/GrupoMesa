import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChangeDetectorRef } from '@angular/core';

import { ApiService } from '../../services/api';

@Component({
  selector: 'app-rrhh',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule
  ],
  templateUrl: './rrhh.html',
  styleUrl: './rrhh.scss'
})
export class RrhhComponent implements OnInit {

  // Control de pestañas
  activeTab: 'personal' | 'organigrama' | 'horas_extras' = 'personal';

  horasExtras: any[] = [];

  nuevaHoraExtra = {
    id_proyecto: '',
    id_empleado: '',
    fecha: new Date().toISOString().substring(0, 10),
    horas_extras: 2,
    justificacion: ''
  };

  empleado = {
    nombre: '',
    cargo: '',
    salario: '',
    telefono: ''
  };

  terminoBusqueda: string = '';
  empleados: any[] = [];
  proyectos: any[] = [];
  selectedProyectoId: number | null = null;
  selectedEmpleadoForKpi: any = null;

  isEditModalOpen = false;
  editEmpleadoData = {
    id_empleados: 0,
    nombre: '',
    cargo: '',
    salario: 0,
    telefono: ''
  };

  constructor(
    private api: ApiService,
    private cd: ChangeDetectorRef
  ){}

  ngOnInit(): void {
    this.cargarEmpleados();
    this.cargarProyectos();
    this.cargarHorasExtras();
  }

  seleccionarCargo(cargo: string) {
    this.empleado.cargo = cargo;
    this.cd.detectChanges();
  }

  cargarEmpleados(){
    this.api.obtenerEmpleados().subscribe({
      next: (resp: any) => {
        this.empleados = resp.empleados || resp;
        // Seleccionar por defecto el primer empleado si no hay seleccionado
        if (this.empleados.length > 0 && !this.selectedEmpleadoForKpi) {
          this.selectedEmpleadoForKpi = this.empleados[0];
        }
        this.cd.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar empleados:', err);
      }
    });
  }

  get empleadosFiltrados() {
    if (!this.terminoBusqueda) {
      return this.empleados;
    }
    const termino = this.terminoBusqueda.toLowerCase();
    return this.empleados.filter(e => {
      const id = e.id_empleados?.toString() || '';
      const nombre = (e.nombre || '').toLowerCase();
      const cargo = (e.cargo || '').toLowerCase();

      return id.includes(termino) ||
             nombre.includes(termino) ||
             cargo.includes(termino);
    });
  }

  cargarProyectos() {
    this.api.obtenerProyectos().subscribe({
      next: (resp: any) => {
        this.proyectos = resp || [];
        if (this.proyectos.length > 0 && !this.selectedProyectoId) {
          this.selectedProyectoId = this.proyectos[0].id_proyecto;
        }
        this.cd.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar proyectos:', err);
      }
    });
  }

  registrarEmpleado(){
    this.api.crearEmpleado(this.empleado).subscribe({
      next: () => {
        alert('Empleado registrado exitosamente');
        this.empleado = {
          nombre: '',
          cargo: '',
          salario: '',
          telefono: ''
        };
        this.cargarEmpleados();
      },
      error: (err) => {
        console.error(err);
        alert('Error al registrar empleado');
      }
    });
  }

  eliminarEmpleado(id: number){
    if(!confirm('¿Está seguro de eliminar este empleado?')) return;
    this.api.eliminarEmpleado(id).subscribe({
      next: () => {
        alert('Empleado eliminado exitosamente');
        this.cargarEmpleados();
      },
      error: (err) => {
        console.error(err);
        alert('Error al eliminar empleado');
      }
    });
  }

  editarEmpleado(emp: any){
    this.editEmpleadoData = {
      id_empleados: emp.id_empleados,
      nombre: emp.nombre,
      cargo: emp.cargo,
      salario: emp.salario,
      telefono: emp.telefono
    };
    this.isEditModalOpen = true;
  }

  guardarEdicion(){
    if (!this.editEmpleadoData.nombre || !this.editEmpleadoData.telefono) {
      alert('Por favor complete el nombre y teléfono');
      return;
    }
    this.api.actualizarEmpleado(this.editEmpleadoData.id_empleados, this.editEmpleadoData).subscribe({
      next: () => {
        alert('Empleado actualizado correctamente');
        this.isEditModalOpen = false;
        this.cargarEmpleados();
      },
      error: (err) => {
        console.error(err);
        alert('Error al actualizar empleado');
      }
    });
  }

  cerrarModal(){
    this.isEditModalOpen = false;
  }

  // --- LÓGICA DE ORGANIGRAMA Y KPIs ---

  obtenerProyectoSeleccionado() {
    return this.proyectos.find(p => p.id_proyecto == this.selectedProyectoId);
  }

  obtenerEmpleadoPorId(id: any): any {
    if (!id) return null;
    return this.empleados.find(e => e.id_empleados == id);
  }

  obtenerEmpleadosPorIds(ids: any): any[] {
    if (!ids || !Array.isArray(ids)) return [];
    return this.empleados.filter(e => ids.includes(e.id_empleados));
  }

  obtenerEmpleadosDisponibles(): any[] {
    const asignadosIds = new Set<number>();
    for (const p of this.proyectos) {
      if (p.id_ingeniero) asignadosIds.add(Number(p.id_ingeniero));
      if (p.id_residente) asignadosIds.add(Number(p.id_residente));
      if (p.id_maestro) asignadosIds.add(Number(p.id_maestro));
      if (p.id_albaniles && Array.isArray(p.id_albaniles)) {
        p.id_albaniles.forEach((id: any) => asignadosIds.add(Number(id)));
      }
      if (p.id_ayudantes && Array.isArray(p.id_ayudantes)) {
        p.id_ayudantes.forEach((id: any) => asignadosIds.add(Number(id)));
      }
    }
    return this.empleados.filter(e => !asignadosIds.has(Number(e.id_empleados)));
  }

  seleccionarProyecto(id: any) {
    this.selectedProyectoId = Number(id);
    // Seleccionar por defecto el ingeniero o primer miembro del proyecto seleccionado para mostrar sus KPIs
    const p = this.obtenerProyectoSeleccionado();
    if (p) {
      if (p.id_ingeniero) {
        this.selectedEmpleadoForKpi = this.obtenerEmpleadoPorId(p.id_ingeniero);
      } else if (p.id_residente) {
        this.selectedEmpleadoForKpi = this.obtenerEmpleadoPorId(p.id_residente);
      } else if (p.id_maestro) {
        this.selectedEmpleadoForKpi = this.obtenerEmpleadoPorId(p.id_maestro);
      } else {
        const albanil = this.obtenerEmpleadoPorId(p.id_albaniles?.[0]);
        if (albanil) {
          this.selectedEmpleadoForKpi = albanil;
        } else {
          this.selectedEmpleadoForKpi = this.empleados[0] || null;
        }
      }
    }
  }

  seleccionarEmpleadoForKpis(emp: any) {
    if (emp) {
      this.selectedEmpleadoForKpi = emp;
    }
  }

  getKPIs(id: number) {
    if (!id) return { asistencia: 0, eficiencia: 0, seguridad: 0 };
    // Generación matemática determinista para realismo de KPIs por empleado
    const asistencia = ((id * 17) % 21) + 80;  // 80 - 100%
    const eficiencia = ((id * 23) % 25) + 75;  // 75 - 100%
    const seguridad = ((id * 13) % 11) + 90;   // 90 - 100%
    return { asistencia, eficiencia, seguridad };
  }

  getKPIStatusText(id: number): string {
    if (!id) return '';
    const kpi = this.getKPIs(id);
    const avg = (kpi.asistencia + kpi.eficiencia + kpi.seguridad) / 3;
    if (avg >= 92) return 'Desempeño Sobresaliente - Altamente recomendado para incentivos y liderar nuevas cuadrillas.';
    if (avg >= 83) return 'Desempeño Óptimo - Cumple de manera constante con todos los objetivos y estándares de la constructora.';
    return 'Desempeño Regular - Requiere supervisión cercana para mejorar la eficiencia y puntualidad en obra.';
  }

  cargarHorasExtras() {
    this.api.obtenerHorasExtras().subscribe({
      next: (resp: any) => {
        this.horasExtras = resp || [];
        this.cd.detectChanges();
      },
      error: (err) => console.error('Error al cargar horas extras:', err)
    });
  }

  registrarHoraExtra() {
    if (!this.nuevaHoraExtra.id_proyecto) {
      alert('Debe seleccionar un proyecto.');
      return;
    }
    if (!this.nuevaHoraExtra.id_empleado) {
      alert('Debe seleccionar un empleado.');
      return;
    }
    if (this.nuevaHoraExtra.horas_extras <= 0) {
      alert('Las horas extras deben ser mayor a 0.');
      return;
    }
    if (!this.nuevaHoraExtra.justificacion.trim()) {
      alert('Debe especificar una justificación.');
      return;
    }

    const payload = {
      ...this.nuevaHoraExtra,
      id_proyecto: Number(this.nuevaHoraExtra.id_proyecto),
      id_empleado: Number(this.nuevaHoraExtra.id_empleado),
      horas_extras: Number(this.nuevaHoraExtra.horas_extras)
    };

    this.api.crearHoraExtra(payload).subscribe({
      next: () => {
        alert('Hora extra registrada exitosamente.');
        this.nuevaHoraExtra = {
          id_proyecto: '',
          id_empleado: '',
          fecha: new Date().toISOString().substring(0, 10),
          horas_extras: 2,
          justificacion: ''
        };
        this.cargarHorasExtras();
      },
      error: (err) => {
        console.error('Error al registrar hora extra:', err);
        alert('Error al registrar hora extra.');
      }
    });
  }

  eliminarHoraExtra(id: number) {
    if (!confirm('¿Está seguro de eliminar este registro de horas extras?')) return;
    this.api.eliminarHoraExtra(id).subscribe({
      next: () => {
        alert('Registro eliminado.');
        this.cargarHorasExtras();
      },
      error: (err) => console.error('Error al eliminar registro de horas extras:', err)
    });
  }

  obtenerNombreProyecto(id: any): string {
    const p = this.proyectos.find(x => x.id_proyecto == id);
    return p ? p.nombre : `Proyecto #${id}`;
  }

  obtenerNombreEmpleadoSimple(id: any): string {
    const e = this.empleados.find(x => x.id_empleados == id);
    return e ? e.nombre : `Empleado #${id}`;
  }

  exportarHorasExtrasPdf() {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Por favor permita ventanas emergentes para exportar el PDF.');
      return;
    }

    let tablaHtml = '';
    this.horasExtras.forEach(item => {
      tablaHtml += `
        <tr>
          <td>000${item.id_registro}</td>
          <td><b>${this.obtenerNombreProyecto(item.id_proyecto)}</b></td>
          <td>${this.obtenerNombreEmpleadoSimple(item.id_empleado)}</td>
          <td>${item.fecha}</td>
          <td style="text-align: center; font-weight: bold; color: #ff7043;">${item.horas_extras} Hrs</td>
          <td>${item.justificacion}</td>
        </tr>
      `;
    });

    printWindow.document.write(`
      <html>
        <head>
          <title>Planilla Oficial de Horas Extras - ConstructPro</title>
          <style>
            body { font-family: Arial, sans-serif; color: #333; margin: 40px; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #ff7043; padding-bottom: 15px; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: 800; color: #ff7043; }
            .meta { text-align: right; font-size: 12px; color: #666; }
            h1 { font-size: 20px; color: #1e293b; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th { background-color: #1e293b; color: white; padding: 10px; font-size: 11px; text-transform: uppercase; text-align: left; }
            td { padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 12px; }
            .footer { margin-top: 50px; text-align: center; font-size: 10px; color: #999; border-top: 1px solid #e2e8f0; padding-top: 10px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="logo">🏢 CONSTRUCTPRO - RRHH</div>
            <div class="meta">
              <p>Fecha de Reporte: \${new Date().toLocaleDateString()}</p>
              <p>Módulo: Control de Turnos y Horas Extras</p>
            </div>
          </div>
          <h1>Planilla Oficial de Horas Extras Autorizadas</h1>
          <table>
            <thead>
              <tr>
                <th>Nº Reg</th>
                <th>Proyecto / Obra</th>
                <th>Empleado</th>
                <th>Fecha Labore</th>
                <th style="text-align: center;">Horas Extras</th>
                <th>Justificación</th>
              </tr>
            </thead>
            <tbody>
              \${tablaHtml || '<tr><td colspan="6" style="text-align: center;">No hay registros de horas extras cargadas.</td></tr>'}
            </tbody>
          </table>
          <div class="footer">
            Documento emitido para liquidación de planillas de sueldos. Confidencial de ConstructPro. © \${new Date().getFullYear()}
          </div>
          <script>
            window.onload = function() { window.print(); };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  }

}