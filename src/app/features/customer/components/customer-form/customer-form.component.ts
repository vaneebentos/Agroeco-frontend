import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges
} from '@angular/core';

import { Customer, CustomerFormData } from '../../models/customer.model';
import { formatCuit, unformatCuit } from '../../../../shared/utils/cuit.util';

import {
  FormControl,
  FormGroup,
  Validators,
  ReactiveFormsModule
} from '@angular/forms';

@Component({
  selector: 'app-customer-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './customer-form.component.html',
  styleUrl: './customer-form.component.css'
})
export class CustomerFormComponent implements OnChanges {

  @Input() customer: Customer | null = null;
  @Input() serverError: string | null = null;

  @Output() save = new EventEmitter<CustomerFormData>();
  @Output() cancel = new EventEmitter<void>();


  get isEditMode(): boolean {
    return this.customer !== null;
  }

  form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(100),
        Validators.pattern(/.*\S.*/)
      ]
    }),

    email: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.email,
        Validators.maxLength(1500)
      ]
    }),

    phone: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/^[0-9+\-() ]{8,20}$/)
      ]
    }),

    cuit: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/^\d{2}-\d{8}-\d$/)
      ]
    })
  });


  ngOnChanges(changes: SimpleChanges): void {
    if (changes['customer']) {
      if (this.customer) {
        this.form.patchValue({
          name: this.customer.name ?? '',
          email: this.customer.email ?? '',
          phone: this.customer.phone ?? '',
          cuit: formatCuit(this.customer.cuit)
        });
      } else {
        this.resetForm();
      }
    }
  }


  onCuitInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const selectionStart = input.selectionStart ?? input.value.length;
    const digitsBeforeCursor = input.value
      .slice(0, selectionStart)
      .replace(/\D/g, '').length;

    const formatted = formatCuit(input.value);
    this.form.controls.cuit.setValue(formatted);

    if (input.value !== formatted) {
      input.value = formatted;
    }

    const newCursorPosition = this.getCursorPositionForDigits(
      formatted,
      digitsBeforeCursor
    );
    input.setSelectionRange(newCursorPosition, newCursorPosition);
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


  saveCustomer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const rawValue = this.form.getRawValue();
    this.save.emit({
      ...rawValue,
      cuit: unformatCuit(rawValue.cuit)
    });
  }


  cancelForm(): void {
    this.cancel.emit();
  }


  resetForm(): void {
    this.form.reset({
      name: '',
      email: '',
      phone: '',
      cuit: ''
    });
  }


  getError(field: string): string | null {
    const control = this.form.get(field);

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

    if (control.hasError('email')) {
      return 'Ingrese un email válido.';
    }

    if (control.hasError('pattern')) {
      if (field === 'name') {
        return 'El nombre no puede contener solamente espacios.';
      }

      if (field === 'phone') {
        return 'El teléfono debe tener entre 8 y 20 caracteres y contener solo números o símbolos permitidos.';
      }

      if (field === 'cuit') {
        return 'El CUIT debe tener 11 dígitos (ej: 27-12345678-1).';
      }
    }

    return null;
  }
}
