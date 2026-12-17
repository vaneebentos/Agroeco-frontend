import { Component, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { QuoteService } from '../../core/services/quote.service';
import { ProducerFormData } from '../../shared/models/quote.model';
import { formatCuit, unformatCuit } from '../../shared/utils/cuit.util';

export type CuitLookupState =
  | 'idle'
  | 'checking'
  | 'existing_active'
  | 'existing_inactive'
  | 'new_customer'
  | 'error';

const EMPTY_FORM: ProducerFormData = {
  fullName: '',
  cuit: '',
  farm: '',
  locality: '',
  phone: '',
  email: '',
  comments: ''
};

@Component({
  selector: 'app-quote',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './quote.component.html',
  styleUrls: ['./quote.component.css']
})
export class QuoteComponent implements OnDestroy {
  quoteService = inject(QuoteService);

  private cuitLookupSub: Subscription | null = null;

  // Producer form stored as a Signal so computed() updates live on every keystroke
  formData = signal<ProducerFormData>({ ...EMPTY_FORM });

  cuitState = signal<CuitLookupState>('idle');

  // Validation errors per field
  errors = {
    fullName: '',
    email: '',
    cuit: '',
    phone: '',
    products: ''
  };

  isSubmitting = signal<boolean>(false);
  submitSuccess = signal<string | null>(null);
  submitError = signal<string | null>(null);

  readonly isExistingActiveCustomer = computed(
    () => this.cuitState() === 'existing_active'
  );

  readonly isInactiveCustomer = computed(
    () => this.cuitState() === 'existing_inactive'
  );

  readonly showNewCustomerFields = computed(() => {
    const state = this.cuitState();
    return state === 'new_customer' || state === 'error';
  });

  // Real-time generated message
  previewMessage = computed(() => {
    const items = this.quoteService.items();
    const totalHa = this.quoteService.totalHectares();
    const f = this.formData();
    const state = this.cuitState();

    let text = `Hola equipo AgroEco,\n\nSolicito cotización por los siguientes productos:\n\n`;

    if (items.length === 0) {
      text += `(No has cargado productos al pedido aún)\n\n`;
    } else {
      items.forEach(item => {
        text += `• ${item.seed.name} (${(item.seed.crop || '').toLowerCase()}) - ${item.hectares} ha - Temporada ${item.season}\n`;
      });
      text += `\nTotal de hectáreas: ${totalHa} ha\n\n`;
    }

    text += `Datos del productor:\n`;
    text += `CUIT: ${f.cuit || '-'}\n`;

    if (state === 'existing_active') {
      text += `Condición: Cliente registrado en AgroEco (se usarán los datos de su ficha)\n`;
    } else {
      text += `Nombre: ${f.fullName || '-'}\n`;
      text += `Teléfono: ${f.phone || '-'}\n`;
      text += `Correo: ${f.email || '-'}\n`;
    }

    text += `Establecimiento: ${f.farm || '-'}\n`;
    text += `Localidad / Zona: ${f.locality || '-'}\n`;
    if (f.comments) {
      text += `Comentarios: ${f.comments}\n`;
    }

    return text;
  });

  ngOnDestroy(): void {
    this.cuitLookupSub?.unsubscribe();
  }

  updateField<K extends keyof ProducerFormData>(field: K, value: ProducerFormData[K]): void {
    this.formData.update(current => ({ ...current, [field]: value }));
    if (field === 'fullName') this.errors.fullName = '';
    if (field === 'email') this.errors.email = '';
    if (field === 'phone') this.errors.phone = '';
  }

  onCuitInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const selectionStart = input.selectionStart ?? input.value.length;
    const digitsBeforeCursor = input.value
      .slice(0, selectionStart)
      .replace(/\D/g, '').length;

    const formatted = formatCuit(input.value);
    if (input.value !== formatted) {
      input.value = formatted;
    }

    const newCursorPosition = this.getCursorPositionForDigits(
      formatted,
      digitsBeforeCursor
    );
    input.setSelectionRange(newCursorPosition, newCursorPosition);

    this.onCuitChange(formatted);
  }

  private getCursorPositionForDigits(
    formatted: string,
    digitCount: number
  ): number {
    if (digitCount <= 0) {
      return 0;
    }

    let seenDigits = 0;
    for (let i = 0; i < formatted.length; i++) {
      if (/\d/.test(formatted[i])) {
        seenDigits++;
        if (seenDigits === digitCount) {
          return i + 1;
        }
      }
    }

    return formatted.length;
  }

  onCuitChange(value: string): void {
    const formattedCuit = formatCuit(value);
    const cleanCuit = unformatCuit(value);
    this.formData.update(current => ({ ...current, cuit: formattedCuit }));
    this.errors.cuit = '';

    this.cuitLookupSub?.unsubscribe();

    if (!/^\d{11}$/.test(cleanCuit)) {
      this.cuitState.set('idle');
      return;
    }

    this.cuitState.set('checking');
    this.cuitLookupSub = this.quoteService.checkCustomerByCuit(cleanCuit).subscribe({
      next: status => {
        if (status.exists && status.active) {
          this.cuitState.set('existing_active');
          this.errors.fullName = '';
          this.errors.email = '';
          this.errors.phone = '';
        } else if (status.exists && !status.active) {
          this.cuitState.set('existing_inactive');
        } else {
          this.cuitState.set('new_customer');
        }
      },
      error: () => {
        this.cuitState.set('error');
      }
    });
  }

  updateItem(seedId: number, hectares: number, season: string) {
    this.quoteService.updateItem(seedId, hectares, season);
  }

  removeItem(seedId: number) {
    this.quoteService.removeItem(seedId);
  }

  clearAll() {
    if (confirm('¿Deseas vaciar tu lista de productos a cotizar?')) {
      this.quoteService.clearCart();
    }
  }

  addSampleSeed() {
    this.quoteService.addItem(
      {
        id: 2,
        name: 'LG 30646',
        crop: 'Maíz',
        type: 'HIBRIDA',
        description: 'Estabilidad y potencial en todos los ambientes.',
        availableSeasons: ['2025/26 Temprana', '2025/26 Tardía']
      },
      50,
      '2025/26 Temprana'
    );
  }

  validateForm(): boolean {
    this.errors = {
      fullName: '',
      email: '',
      cuit: '',
      phone: '',
      products: ''
    };
    let isValid = true;
    const f = this.formData();

    // 1. Products in cart
    if (this.quoteService.items().length === 0) {
      this.errors.products =
        'Tu lista de productos a cotizar está vacía. Añade semillas desde el catálogo.';
      isValid = false;
    } else {
      const hasInvalidQuantity = this.quoteService
        .items()
        .some(i => !i.hectares || i.hectares <= 0);
      if (hasInvalidQuantity) {
        this.errors.products =
          'Todas las semillas deben tener al menos 1 hectárea especificada.';
        isValid = false;
      }
    }

    // 2. CUIT (required, 11 digits formatted as XX-XXXXXXXX-X)
    const cuitDigits = unformatCuit(f.cuit);
    if (!cuitDigits) {
      this.errors.cuit = 'El número de CUIT es obligatorio.';
      isValid = false;
    } else if (!/^\d{11}$/.test(cuitDigits)) {
      this.errors.cuit = 'El CUIT debe tener 11 dígitos (ej: 27-12345678-1).';
      isValid = false;
    } else if (this.cuitState() === 'existing_inactive') {
      this.errors.cuit =
        'Este CUIT pertenece a un cliente dado de baja. Comunicate con administración.';
      isValid = false;
    }

    // 3. Contact fields are only required when the CUIT is not an active existing customer
    if (!this.isExistingActiveCustomer()) {
      const fullName = f.fullName.trim();
      if (!fullName) {
        this.errors.fullName = 'El nombre y apellido es obligatorio para nuevos clientes.';
        isValid = false;
      } else if (fullName.length < 3) {
        this.errors.fullName = 'Debe contener al menos 3 caracteres.';
        isValid = false;
      } else if (/^\d+$/.test(fullName)) {
        this.errors.fullName = 'El nombre no puede consistir únicamente en números.';
        isValid = false;
      }

      const email = f.email.trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email) {
        this.errors.email = 'El correo electrónico es obligatorio para nuevos clientes.';
        isValid = false;
      } else if (!emailRegex.test(email)) {
        this.errors.email =
          'Ingresa un correo electrónico válido (ej: nombre@dominio.com).';
        isValid = false;
      }

      const phone = f.phone.trim();
      if (phone) {
        const phoneDigits = phone.replace(/[^\d]/g, '');
        if (phoneDigits.length < 6) {
          this.errors.phone = 'El teléfono debe contener al menos 6 dígitos numéricos.';
          isValid = false;
        } else if (!/^[\d\s\+\-\(\)]+$/.test(phone)) {
          this.errors.phone = 'El teléfono contiene caracteres no permitidos.';
          isValid = false;
        }
      }
    }

    return isValid;
  }

  submitRequest() {
    this.submitSuccess.set(null);
    this.submitError.set(null);

    if (this.cuitState() === 'checking') {
      this.submitError.set('Aguardá un instante mientras verificamos tu CUIT...');
      return;
    }

    if (!this.validateForm()) {
      if (this.errors.products) {
        this.submitError.set(this.errors.products);
      } else if (this.isInactiveCustomer()) {
        this.submitError.set(this.errors.cuit);
      } else {
        this.submitError.set(
          'Por favor corrige los datos señalados en el formulario antes de enviar.'
        );
      }
      return;
    }

    const wasExisting = this.isExistingActiveCustomer();
    const submittedEmail = this.formData().email.trim();
    this.isSubmitting.set(true);

    this.quoteService.submitQuote(this.formData(), wasExisting).subscribe({
      next: createdQuote => {
        this.isSubmitting.set(false);
        const mailNotice = wasExisting
          ? 'a tu correo registrado como cliente de AgroEco'
          : `a ${submittedEmail}`;

        this.submitSuccess.set(
          `¡Tu solicitud de cotización #${createdQuote.id} fue registrada con éxito! Se ha enviado la notificación ${mailNotice} y al equipo comercial.`
        );
        this.quoteService.clearCart();
        this.formData.set({ ...EMPTY_FORM });
        this.cuitState.set('idle');
      },
      error: err => {
        this.isSubmitting.set(false);
        const backendError = err?.error?.error || err?.error?.message;
        if (backendError) {
          this.submitError.set(backendError);
        } else {
          this.submitError.set(
            'No se pudo conectar con el servidor (http://localhost:3000). Asegúrate de que la API esté en ejecución.'
          );
        }
      }
    });
  }
}
