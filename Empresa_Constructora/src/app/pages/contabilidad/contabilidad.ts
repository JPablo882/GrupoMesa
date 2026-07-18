import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api';

@Component({
  selector: 'app-contabilidad',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule
  ],
  templateUrl: './contabilidad.html',
  styleUrl: './contabilidad.scss'
})
export class ContabilidadComponent implements OnInit {

  // Control de vistas (pestaña activa)
  activeTab: 'registro' | 'historial' = 'registro';

  // Datos para listas desplegables
  proyectos: any[] = [];
  empleados: any[] = [];
  movimientos: any[] = [];

  // Datos del Formulario de Ingreso
  ingresoData = {
    id_proyecto: '',
    monto: null as number | null,
    fecha: this.getTodayDateString(),
    descripcion: ''
  };

  // Datos del Formulario de Egreso
  egresoData = {
    id_empleado: '',
    monto: null as number | null,
    fecha: this.getTodayDateString(),
    descripcion: ''
  };

  // Estadísticas contables
  totalIngresos = 0;
  totalEgresos = 0;
  balanceNeto = 0;

  // Estados de carga e interacción
  cargando = false;
  mensajeExito: string | null = null;
  mensajeError: string | null = null;
  filtroHistorial: 'todos' | 'ingresos' | 'egresos' = 'todos';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos() {
    this.cargando = true;
    this.api.obtenerProyectos().subscribe({
      next: (projs) => {
        this.proyectos = projs || [];
      },
      error: (err) => console.error('Error al obtener proyectos:', err)
    });

    this.api.obtenerEmpleados().subscribe({
      next: (emps) => {
        this.empleados = emps || [];
      },
      error: (err) => console.error('Error al obtener empleados:', err)
    });

    this.cargarMovimientos();
  }

  cargarMovimientos() {
    this.api.obtenerMovimientosFinancieros().subscribe({
      next: (movs) => {
        this.movimientos = movs || [];
        this.calcularEstadisticas();
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al obtener movimientos financieros:', err);
        this.cargando = false;
      }
    });
  }

  calcularEstadisticas() {
    let ing = 0;
    let egr = 0;
    this.movimientos.forEach(mov => {
      const monto = Number(mov.monto) || 0;
      if ((mov.tipo_movimiento || '').toLowerCase() === 'ingreso') {
        ing += monto;
      } else if ((mov.tipo_movimiento || '').toLowerCase() === 'egreso') {
        egr += monto;
      }
    });
    this.totalIngresos = ing;
    this.totalEgresos = egr;
    this.balanceNeto = ing - egr;
  }

  onEmpleadoChange() {
    if (!this.egresoData.id_empleado) {
      this.egresoData.monto = null;
      this.egresoData.descripcion = '';
      return;
    }
    const empId = Number(this.egresoData.id_empleado);
    const emp = this.empleados.find(e => e.id_empleados === empId);
    if (emp) {
      this.egresoData.monto = Number(emp.salario) || 0;
      this.egresoData.descripcion = `Pago de sueldo a trabajador: ${emp.nombre} (${emp.cargo})`;
    }
  }

  onProyectoChange() {
    if (!this.ingresoData.id_proyecto) {
      this.ingresoData.descripcion = '';
      return;
    }
    const projId = Number(this.ingresoData.id_proyecto);
    const proj = this.proyectos.find(p => p.id_proyecto === projId);
    if (proj) {
      this.ingresoData.descripcion = `Ingreso total del proyecto: ${proj.nombre}`;
    }
  }

  registrarIngreso() {
    if (!this.ingresoData.id_proyecto || !this.ingresoData.monto || this.ingresoData.monto <= 0) {
      this.mostrarMensaje('Por favor, selecciona un proyecto e ingresa un monto válido.', true);
      return;
    }

    const projId = Number(this.ingresoData.id_proyecto);
    const proj = this.proyectos.find(p => p.id_proyecto === projId);

    const payload = {
      id_proyecto: projId,
      tipo_movimiento: 'Ingreso',
      categoria: 'Proyectos',
      monto: this.ingresoData.monto,
      fecha: this.ingresoData.fecha,
      descripcion: this.ingresoData.descripcion || `Ingreso de proyecto: ${proj ? proj.nombre : projId}`
    };

    this.api.crearMovimientoFinanciero(payload).subscribe({
      next: () => {
        this.mostrarMensaje('Ingreso contable registrado con éxito.', false);
        this.limpiarFormularioIngreso();
        this.cargarMovimientos();
      },
      error: (err) => {
        console.error('Error al registrar ingreso:', err);
        this.mostrarMensaje('No se pudo registrar el ingreso. Verifica los datos.', true);
      }
    });
  }

  registrarEgreso() {
    if (!this.egresoData.id_empleado || !this.egresoData.monto || this.egresoData.monto <= 0) {
      this.mostrarMensaje('Por favor, selecciona un trabajador de recursos humanos e ingresa un monto válido.', true);
      return;
    }

    const empId = Number(this.egresoData.id_empleado);
    const emp = this.empleados.find(e => e.id_empleados === empId);

    const payload = {
      tipo_movimiento: 'Egreso',
      categoria: 'Sueldos',
      monto: this.egresoData.monto,
      fecha: this.egresoData.fecha,
      descripcion: this.egresoData.descripcion || `Pago de sueldo a trabajador: ${emp ? emp.nombre : empId}`
    };

    this.api.crearMovimientoFinanciero(payload).subscribe({
      next: () => {
        this.mostrarMensaje('Egreso contable registrado con éxito.', false);
        this.limpiarFormularioEgreso();
        this.cargarMovimientos();
      },
      error: (err) => {
        console.error('Error al registrar egreso:', err);
        this.mostrarMensaje('No se pudo registrar el egreso. Verifica los datos.', true);
      }
    });
  }

  mostrarMensaje(msg: string, esError: boolean) {
    if (esError) {
      this.mensajeError = msg;
      this.mensajeExito = null;
    } else {
      this.mensajeExito = msg;
      this.mensajeError = null;
    }
    setTimeout(() => {
      this.mensajeError = null;
      this.mensajeExito = null;
    }, 5000);
  }

  limpiarFormularioIngreso() {
    this.ingresoData = {
      id_proyecto: '',
      monto: null,
      fecha: this.getTodayDateString(),
      descripcion: ''
    };
  }

  limpiarFormularioEgreso() {
    this.egresoData = {
      id_empleado: '',
      monto: null,
      fecha: this.getTodayDateString(),
      descripcion: ''
    };
  }

  getTodayDateString(): string {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  getNombreProyecto(idProyecto: any): string {
    if (!idProyecto) return 'Sin Proyecto';
    const p = this.proyectos.find(proj => proj.id_proyecto == idProyecto);
    return p ? p.nombre : `Proyecto #${idProyecto}`;
  }

  get movimientosFiltrados() {
    if (this.filtroHistorial === 'ingresos') {
      return this.movimientos.filter(m => (m.tipo_movimiento || '').toLowerCase() === 'ingreso');
    }
    if (this.filtroHistorial === 'egresos') {
      return this.movimientos.filter(m => (m.tipo_movimiento || '').toLowerCase() === 'egreso');
    }
    return this.movimientos;
  }
}
