import { Injectable, signal, computed } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, of, throwError } from 'rxjs';
import {
  CartItem,
  CuitStatusResponse,
  ProducerFormData,
  Quote,
  QuotePayload
} from '../../shared/models/quote.model';
import { Seed } from '../../shared/models/seed.model';

const DEFAULT_SEASONS = ['2025/26 Temprana', '2025/26 Tardía'];

@Injectable({
  providedIn: 'root'
})
export class QuoteService {
  private apiUrl = 'http://localhost:3000/quotes';
  private customersUrl = 'http://localhost:3000/customers';
  private storageKey = 'agroeco_cotizacion_cart';

  private cartItems = signal<CartItem[]>(this.loadCartFromStorage());

  readonly items = this.cartItems.asReadonly();

  readonly totalHectares = computed(() => {
    return this.cartItems().reduce((acc, item) => acc + (Number(item.hectares) || 0), 0);
  });

  readonly count = computed(() => {
    return this.cartItems().length;
  });

  constructor(private http: HttpClient) {}

  addItem(seed: Seed, hectares: number = 50, season?: string) {
    const seasons =
      seed.availableSeasons && seed.availableSeasons.length >= 2
        ? seed.availableSeasons
        : DEFAULT_SEASONS;

    const seedWithSeasons: Seed = {
      ...seed,
      availableSeasons: seasons
    };

    const current = this.cartItems();
    const existingIndex = current.findIndex(i => i.seedId === Number(seedWithSeasons.id));
    const selectedSeason = season || seasons[0] || '2025/26 Temprana';

    if (existingIndex > -1) {
      const updated = [...current];
      updated[existingIndex] = {
        ...updated[existingIndex],
        seed: seedWithSeasons,
        hectares: updated[existingIndex].hectares + hectares,
        season: selectedSeason
      };
      this.saveCart(updated);
    } else {
      const newItem: CartItem = {
        seedId: Number(seedWithSeasons.id),
        seed: seedWithSeasons,
        hectares: hectares,
        season: selectedSeason
      };
      this.saveCart([...current, newItem]);
    }
  }

  updateItem(seedId: number, hectares: number, season: string) {
    const updated = this.cartItems().map(item => {
      if (item.seedId === seedId) {
        return { ...item, hectares: Math.max(1, Number(hectares) || 1), season };
      }
      return item;
    });
    this.saveCart(updated);
  }

  removeItem(seedId: number) {
    const updated = this.cartItems().filter(i => i.seedId !== seedId);
    this.saveCart(updated);
  }

  clearCart() {
    this.saveCart([]);
  }

  /** Checks publicly whether an 11-digit CUIT is already registered and active. */
  checkCustomerByCuit(cleanCuit: string): Observable<CuitStatusResponse> {
    return this.http
      .get<CuitStatusResponse>(`${this.customersUrl}/cuit/${encodeURIComponent(cleanCuit)}`)
      .pipe(
        catchError((err: HttpErrorResponse) => {
          if (err.status === 404) {
            return of({ exists: false, active: false });
          }
          return throwError(() => err);
        })
      );
  }

  /** Sends the quote request to the backend (`POST /quotes`). */
  submitQuote(formData: ProducerFormData, isExistingCustomer: boolean = false): Observable<Quote> {
    const seedsPayload = this.cartItems().map(item => ({
      seedId: item.seedId,
      quantity: item.hectares,
      name: item.seed?.name,
      crop: item.seed?.crop,
      season: item.season
    }));

    const generatedNotes = `Establecimiento: ${formData.farm || 'No especificado'} | Localidad: ${formData.locality || 'No especificado'}. Comentarios: ${formData.comments || 'Sin comentarios adicionales.'}`;

    const cleanCuit = formData.cuit.replace(/\D/g, '');

    const payload: QuotePayload = {
      cuit: cleanCuit,
      notes: generatedNotes,
      seeds: seedsPayload,
      ...(isExistingCustomer
        ? {}
        : {
            customerName: formData.fullName.trim(),
            customerEmail: formData.email.trim(),
            phone: formData.phone.trim() || undefined
          })
    };

    return this.http.post<Quote>(this.apiUrl, payload);
  }

  /** Fetches all quotes for the administration panel (`GET /quotes`). */
  getQuotes(): Observable<Quote[]> {
    return this.http.get<Quote[]>(this.apiUrl);
  }

  /** Updates a quote status (`PATCH /quotes/:id/status`). */
  updateQuoteStatus(id: number, status: string): Observable<Quote> {
    return this.http.patch<Quote>(`${this.apiUrl}/${id}/status`, { status });
  }

  /** Deletes a quote (`DELETE /quotes/:id`). */
  deleteQuote(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  private saveCart(items: CartItem[]) {
    this.cartItems.set(items);
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(items));
    } catch (e) {
      console.warn('No se pudo guardar en localStorage', e);
    }
  }

  private loadCartFromStorage(): CartItem[] {
    try {
      const data = localStorage.getItem(this.storageKey);
      if (data) {
        const parsed: CartItem[] = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.every(item => item && item.seedId !== undefined && item.seed)) {
          return parsed.map(item => ({
            ...item,
            seed: {
              ...item.seed,
              availableSeasons:
                item.seed?.availableSeasons && item.seed.availableSeasons.length >= 2
                  ? item.seed.availableSeasons
                  : DEFAULT_SEASONS
            }
          }));
        }
      }
    } catch (e) {
      console.warn('Error leyendo carrito de localStorage', e);
    }
    return [
      {
        seedId: 2,
        seed: {
          id: 2,
          name: 'LG 30646',
          crop: 'Maíz',
          type: 'HIBRIDA',
          isNew: true,
          description: 'Estabilidad y potencial en todos los ambientes.',
          cycle: 'Medio',
          relativeMaturity: '120',
          density: '70.000 - 80.000 pl/ha',
          technology: 'VIP3',
          environment: 'Alto potencial, Intermedio',
          adaptationZones: ['Núcleo'],
          availableSeasons: DEFAULT_SEASONS
        },
        hectares: 50,
        season: '2025/26 Temprana'
      }
    ];
  }
}
