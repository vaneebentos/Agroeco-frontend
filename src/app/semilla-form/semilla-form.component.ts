import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { SemillaService } from '../shared/semilla.service';
import { ItemSanidad, TipoCiclo } from '../shared/models/semilla.model';

const SANIDAD_POR_CULTIVO: Record<number, ItemSanidad[]> = {
  1: [
    { nombre: 'Tolerancia a Mancha Ojo de Rana (MOR)', puntos: 5 },
    { nombre: 'Tolerancia a Phytophthora', puntos: 4 },
    { nombre: 'Tolerancia a Cancro del Tallo', puntos: 5 },
    { nombre: 'Comportamiento frente a vuelco', puntos: 4 },
  ],
  2: [
    { nombre: 'Tolerancia Roya', puntos: 4 },
    { nombre: 'Tolerancia a enfermedades de espiga', puntos: 5 },
    { nombre: 'Tolerancia a Mal de Río IV', puntos: 4 },
    { nombre: 'Tolerancia a Tizón', puntos: 4 },
    { nombre: 'Tolerancia a Cercóspora', puntos: 4 },
  ],
  3: [
    { nombre: 'Tolerancia a Roya Amarilla', puntos: 5 },
    { nombre: 'Tolerancia a Roya Anaranjada', puntos: 4 },
    { nombre: 'Tolerancia a Heladas en pasto', puntos: 5 },
    { nombre: 'Tolerancia a Fusariosis de la espiga', puntos: 4 },
    { nombre: 'Tolerancia a Mancha Amarilla', puntos: 4 },
  ],
  4: [
    { nombre: 'Tolerancia a Phomopsis', puntos: 5 },
    { nombre: 'Resistencia a Downy Mildew', puntos: 5 },
    { nombre: 'Tolerancia a vuelco / quebrado', puntos: 4 },
    { nombre: 'Tolerancia a Sclerotinia', puntos: 4 },
  ],
};

@Component({
  selector: 'app-semilla-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  templateUrl: './semilla-form.component.html',
  styleUrl: './semilla-form.component.css',
})
export class SemillaFormComponent implements OnInit {
  private readonly constructorFormulario = inject(FormBuilder);
  readonly semillaId = signal<string | null>(null);
  readonly cargando = signal(false);
  readonly errorCarga = signal(false);
  readonly esEdicion = computed(() => this.semillaId() !== null);
  readonly guardando = signal(false);
  readonly mensajeError = signal('');

  readonly cultivosOpciones = [
    { id: 1, nombre: 'Soja' },
    { id: 2, nombre: 'Maíz' },
    { id: 3, nombre: 'Trigo' },
    { id: 4, nombre: 'Girasol' },
  ];

  readonly ciclosOpciones: { valor: TipoCiclo; etiqueta: string }[] = [
    { valor: 'Corto', etiqueta: 'Corto' },
    { valor: 'Medio', etiqueta: 'Intermedio (Medio)' },
    { valor: 'Largo', etiqueta: 'Largo' },
  ];

  readonly puntajesSanidad = [
    { valor: 5, etiqueta: '5 ★★★★★ (Muy Alta)' },
    { valor: 4, etiqueta: '4 ★★★★☆ (Alta)' },
    { valor: 3, etiqueta: '3 ★★★☆☆ (Media)' },
    { valor: 2, etiqueta: '2 ★★☆☆☆ (Moderada)' },
    { valor: 1, etiqueta: '1 ★☆☆☆☆ (Baja)' },
  ];

  readonly formulario = this.constructorFormulario.nonNullable.group({
    codigo: [
      '',
      [
        Validators.required,
        Validators.minLength(4),
        Validators.maxLength(20),
        Validators.pattern(/^[A-Z0-9]+-[A-Z0-9]+$/),
      ],
    ],
    nombre: [
      '',
      [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(100),
        Validators.pattern(/^(?=.*\S)[a-zA-ZÀ-ÿ0-9 .\-]+$/),
      ],
    ],
    cultivo_id: [2, [Validators.required]],
    tecnologia: [
      '',
      [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(60),
        Validators.pattern(/^(?=.*\S)[a-zA-ZÀ-ÿ0-9 .,/\-®()]+$/),
      ],
    ],
    tipo: ['HIBRIDA', [Validators.required]],
    categoria: ['PRIMERA' as 'PRIMERA' | 'SEGUNDA', [Validators.required]],
    ciclo: ['Medio' as TipoCiclo, [Validators.required]],
    cruzamiento: [
      '',
      [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(50),
        Validators.pattern(/^(?=.*\S)[a-zA-ZÀ-ÿ0-9 .\-]+$/),
      ],
    ],
    madurez_relativa: [
      '',
      [
        Validators.required,
        Validators.maxLength(20),
        Validators.pattern(/^(GM\s*)?\d{1,3}([.,]\d{1,2})?$/i),
      ],
    ],
    dias_floracion: [
      '',
      [
        Validators.required,
        Validators.pattern(/^\d{2,3}$/),
      ],
    ],
    color_grano: [
      '',
      [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(80),
        Validators.pattern(/^(?=.*\S)[a-zA-ZÀ-ÿ0-9 .,%·\-()]+$/),
      ],
    ],
    altura_planta: [
      '',
      [
        Validators.required,
        Validators.pattern(/^\d([.,]\d{1,2})?$/),
      ],
    ],
    numero_hileras: [
      '',
      [
        Validators.required,
        Validators.pattern(/^(\d{1,2}|-)$/),
      ],
    ],
    stock: [
      0,
      [
        Validators.required,
        Validators.min(1),
        Validators.max(100000),
        Validators.pattern(/^[1-9]\d*$/),
      ],
    ],
    rendimiento_estimado: [
      0,
      [
        Validators.required,
        Validators.min(0.1),
        Validators.max(30),
      ],
    ],
    descripcion: [
      '',
      [
        Validators.required,
        Validators.minLength(5),
        Validators.maxLength(140),
        Validators.pattern(/.*\S.*/),
      ],
    ],
    activo: [true],
    sanidad: this.constructorFormulario.array<FormGroup>([]),
  });

  get arregloSanidad(): FormArray<FormGroup> {
    return this.formulario.controls.sanidad;
  }

  constructor(
    private readonly route: ActivatedRoute,
    private readonly semillaService: SemillaService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.semillaId.set(id);

    if (id) {
      this.cargarSemilla(id);
    } else {
      this.cargarSanidadInicial(SANIDAD_POR_CULTIVO[2]);
    }
  }

  alCambiarCultivo(cultivoId: number): void {
    if (!this.esEdicion()) {
      const plantilla = SANIDAD_POR_CULTIVO[cultivoId] || SANIDAD_POR_CULTIVO[2];
      this.cargarSanidadInicial(plantilla);
    }
  }

  private crearGrupoSanidad(item: ItemSanidad): FormGroup {
    return this.constructorFormulario.nonNullable.group({
      nombre: [
        item.nombre,
        [
          Validators.required,
          Validators.minLength(3),
          Validators.maxLength(80),
          Validators.pattern(/^(?=.*\S)[a-zA-ZÀ-ÿ0-9 ()/\-.,]+$/),
        ],
      ],
      puntos: [Number(item.puntos) || 4, [Validators.required, Validators.min(1), Validators.max(5)]],
    });
  }

  private cargarSanidadInicial(items: ItemSanidad[]): void {
    this.arregloSanidad.clear();
    for (const item of items) {
      this.arregloSanidad.push(this.crearGrupoSanidad(item));
    }
  }

  agregarItemSanidad(): void {
    this.arregloSanidad.push(
      this.crearGrupoSanidad({ nombre: '', puntos: 4 })
    );
  }

  eliminarItemSanidad(indice: number): void {
    if (this.arregloSanidad.length > 1) {
      this.arregloSanidad.removeAt(indice);
    }
  }

  obtenerError(campo: string): string | null {
    const control = this.formulario.get(campo);

    if (!control || (!control.touched && !control.dirty)) {
      return null;
    }

    if (control.hasError('required')) {
      if (campo === 'stock') {
        return 'Este campo es obligatorio. El stock debe ser mayor a cero.';
      }
      return 'Este campo es obligatorio. No se permiten campos vacíos.';
    }

    if (control.hasError('minlength')) {
      return `Debe tener al menos ${control.errors?.['minlength'].requiredLength} caracteres.`;
    }

    if (control.hasError('maxlength')) {
      return `No puede superar los ${control.errors?.['maxlength'].requiredLength} caracteres.`;
    }

    if (control.hasError('min')) {
      if (campo === 'stock') {
        return 'Este campo es obligatorio. El stock debe ser mayor a cero.';
      }
      if (campo === 'rendimiento_estimado') {
        return 'Este campo es obligatorio. El rendimiento debe ser mayor a cero.';
      }
      return `El valor mínimo permitido es ${control.errors?.['min'].min}.`;
    }

    if (control.hasError('max')) {
      return `El valor máximo permitido es ${control.errors?.['max'].max}.`;
    }

    if (control.hasError('pattern')) {
      switch (campo) {
        case 'codigo':
          return 'El código debe usar mayúsculas, números y guion (ej: LG-30646 o AGRO-001).';
        case 'nombre':
          return 'El nombre solo permite letras, números, espacios, puntos o guiones.';
        case 'tecnologia':
          return 'Ingrese una tecnología válida sin símbolos especiales no permitidos.';
        case 'cruzamiento':
          return 'El cruzamiento solo permite letras, números, espacios o guiones (ej: Simple).';
        case 'madurez_relativa':
          return 'Ingrese un valor numérico o grupo de madurez válido (ej: 120 o GM 4.6).';
        case 'dias_floracion':
          return 'Ingrese únicamente números enteros de 2 a 3 dígitos (ej: 73).';
        case 'color_grano':
          return 'El tipo y color de grano solo permite letras, números y símbolos básicos.';
        case 'altura_planta':
          return 'Ingrese una altura válida en metros (ej: 2,11 o 1.75).';
        case 'numero_hileras':
          return 'Ingrese un número entero de 1 a 2 dígitos o "-" si no aplica.';
        case 'stock':
          return 'Este campo es obligatorio. El stock debe ser mayor a cero.';
        case 'descripcion':
        case 'caracteristicas':
          return 'Este campo no puede contener únicamente espacios en blanco.';
        default:
          return 'El formato ingresado no es válido.';
      }
    }

    return null;
  }

  obtenerErrorSanidad(indice: number, campo: string): string | null {
    const grupo = this.arregloSanidad.at(indice);
    const control = grupo?.get(campo);

    if (!control || (!control.touched && !control.dirty)) {
      return null;
    }

    if (control.hasError('required')) {
      return 'Este campo es obligatorio.';
    }

    if (control.hasError('minlength')) {
      return `Debe tener al menos ${control.errors?.['minlength'].requiredLength} caracteres.`;
    }

    if (control.hasError('maxlength')) {
      return `No puede superar los ${control.errors?.['maxlength'].requiredLength} caracteres.`;
    }

    if (control.hasError('pattern')) {
      return 'Solo se permiten letras, números, espacios y paréntesis.';
    }

    return null;
  }

  private cargarSemilla(id: string): void {
    this.cargando.set(true);
    this.mensajeError.set('');

    this.semillaService
      .obtenerSemillaPorId(id)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (semilla) => {
          const cultivoId = Number(semilla.cultivo_id) || 2;
          this.formulario.patchValue({
            codigo: semilla.codigo ?? `AGRO-${semilla.id}`,
            nombre: semilla.nombre ?? '',
            cultivo_id: cultivoId,
            tecnologia: semilla.tecnologia ?? 'VIP3',
            tipo: semilla.tipo === 'COMUN' ? 'COMUN' : 'HIBRIDA',
            categoria: semilla.categoria === 'SEGUNDA' ? 'SEGUNDA' : 'PRIMERA',
            ciclo: (semilla.ciclo as TipoCiclo) ?? 'Medio',
            cruzamiento: semilla.cruzamiento ?? 'Simple',
            madurez_relativa: semilla.madurez_relativa ?? '120',
            dias_floracion: semilla.dias_floracion ?? '73',
            color_grano: semilla.color_grano ?? 'Semidentado amarillo',
            altura_planta: semilla.altura_planta ?? '2,11',
            numero_hileras: semilla.numero_hileras ?? '18',
            stock: semilla.stock !== undefined ? Number(semilla.stock) : 50,
            rendimiento_estimado:
              semilla.rendimiento_estimado !== undefined
                ? Number(semilla.rendimiento_estimado)
                : 12.5,
            descripcion: semilla.descripcion || 'Alto potencial de rendimiento y estabilidad.',
            activo: semilla.activo ?? true,
          });

          const sanidadActual =
            Array.isArray(semilla.sanidad) && semilla.sanidad.length > 0
              ? semilla.sanidad
              : SANIDAD_POR_CULTIVO[cultivoId] || SANIDAD_POR_CULTIVO[2];
          this.cargarSanidadInicial(sanidadActual);
        },
        error: () => {
          this.errorCarga.set(true);
          this.mensajeError.set('No se pudo cargar la semilla solicitada.');
        },
      });
  }

  guardarSemilla(): void {
    if (this.guardando() || this.cargando() || this.errorCarga()) return;

    const valorStock = Number(this.formulario.controls.stock.value);
    if (
      this.formulario.controls.stock.value === null ||
      this.formulario.controls.stock.value === undefined ||
      isNaN(valorStock) ||
      !Number.isInteger(valorStock) ||
      valorStock <= 0
    ) {
      this.formulario.controls.stock.markAsTouched();
      this.formulario.markAllAsTouched();
      this.mensajeError.set(
        'Este campo es obligatorio. El stock debe ser mayor a cero.'
      );
      return;
    }

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.mensajeError.set(
        'Por favor, completá todos los campos obligatorios respetando el formato indicado. No se permiten campos vacíos.'
      );
      return;
    }

    const id = this.semillaId();
    const datosFormulario = this.formulario.getRawValue();
    const categoria = datosFormulario.categoria === 'SEGUNDA' ? 'SEGUNDA' : 'PRIMERA';
    const datosEnvio = {
      ...datosFormulario,
      codigo: datosFormulario.codigo.trim().toUpperCase(),
      nombre: datosFormulario.nombre.trim(),
      tecnologia: datosFormulario.tecnologia.trim(),
      cruzamiento: datosFormulario.cruzamiento.trim(),
      madurez_relativa: datosFormulario.madurez_relativa.trim(),
      dias_floracion: datosFormulario.dias_floracion.trim(),
      color_grano: datosFormulario.color_grano.trim(),
      altura_planta: datosFormulario.altura_planta.trim(),
      numero_hileras: datosFormulario.numero_hileras.trim(),
      descripcion: datosFormulario.descripcion.trim(),
      caracteristicas: '',
      nuevo: !id ? true : undefined,
      sanidad: datosFormulario.sanidad.map((item: any) => ({
        nombre: String(item.nombre || '').trim(),
        puntos: Number(item.puntos) || 4,
      })),
    };

    this.guardando.set(true);
    this.mensajeError.set('');

    const peticion$ = id
      ? this.semillaService.actualizarSemilla(id, datosEnvio)
      : this.semillaService.crearSemilla(datosEnvio);

    peticion$.pipe(finalize(() => this.guardando.set(false))).subscribe({
      next: (semillaGuardada) => {
        if (!id && typeof window !== 'undefined') {
          try {
            const guardadas = JSON.parse(
              window.localStorage.getItem('agroeco_semillas_nuevas') || '[]'
            );
            const claveCodigo = datosEnvio.codigo;
            const claveId = semillaGuardada?.id ? String(semillaGuardada.id) : null;
            const actualizadas = Array.from(
              new Set([...guardadas, claveCodigo, ...(claveId ? [claveId] : [])])
            );
            window.localStorage.setItem(
              'agroeco_semillas_nuevas',
              JSON.stringify(actualizadas)
            );
          } catch {
            // Ignorar error de localStorage
          }
        }

        this.router.navigate(['/admin/panel'], {
          queryParams: {
            alerta: id ? 'editada' : 'creada',
            nombre: semillaGuardada?.nombre || datosEnvio.nombre,
          },
        });
      },
      error: (err) => {
        const errorMensaje = err?.error?.error || err?.error?.message || '';
        this.mensajeError.set(
          errorMensaje || `No se pudo ${id ? 'actualizar' : 'crear'} la semilla. Revisá los datos e intentá nuevamente.`,
        );
      },
    });
  }
}
