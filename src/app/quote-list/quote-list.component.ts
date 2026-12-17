import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { QuoteService } from '../core/services/quote.service';
import { Quote } from '../shared/models/quote.model';
import { formatCuit, unformatCuit } from '../shared/utils/cuit.util';

export interface ParsedNotes {
  farm: string | null;
  locality: string | null;
  comments: string | null;
}

@Component({
  selector: 'app-quote-list',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './quote-list.component.html',
  styleUrl: './quote-list.component.css'
})
export class QuoteListComponent implements OnInit {
  private readonly quoteService = inject(QuoteService);

  readonly quotes = signal<Quote[]>([]);
  readonly loading = signal<boolean>(false);
  readonly searchTerm = signal<string>('');
  readonly serverError = signal<string | null>(null);

  readonly totalQuotes = computed(() => this.quotes().length);

  readonly totalRequestedHectares = computed(() =>
    this.quotes().reduce((sum, q) => sum + this.totalHectares(q), 0)
  );

  readonly uniqueCustomersCount = computed(() => {
    const ids = new Set(this.quotes().map(q => q.customerId));
    return ids.size;
  });

  readonly formatCuit = formatCuit;

  readonly filteredQuotes = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) return this.quotes();
    const termDigits = unformatCuit(term);

    return this.quotes().filter(q => {
      const seedsText = (q.seeds || [])
        .map(s => `${s.name || ''} ${s.seedId}`)
        .join(' ')
        .toLowerCase();
      const rawCuit = (q.cuit || '').toLowerCase();
      const formattedCuit = formatCuit(q.cuit).toLowerCase();

      return (
        String(q.id).includes(term) ||
        String(q.customerId).includes(term) ||
        (q.customerName || '').toLowerCase().includes(term) ||
        rawCuit.includes(term) ||
        formattedCuit.includes(term) ||
        (termDigits.length > 0 && unformatCuit(q.cuit).includes(termDigits)) ||
        (q.customerEmail || '').toLowerCase().includes(term) ||
        (q.notes || '').toLowerCase().includes(term) ||
        seedsText.includes(term)
      );
    });
  });

  ngOnInit(): void {
    this.loadQuotes();
  }

  loadQuotes(): void {
    this.loading.set(true);
    this.serverError.set(null);

    this.quoteService.getQuotes().subscribe({
      next: data => {
        this.quotes.set(data);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.serverError.set(
          err.error?.message || err.error?.error || 'No se pudieron cargar las solicitudes de cotización.'
        );
      }
    });
  }

  onSearchInput(value: string): void {
    this.searchTerm.set(value);
  }

  totalHectares(quote: Quote): number {
    return (quote.seeds || []).reduce((acc, s) => acc + (Number(s.quantity) || 0), 0);
  }

  parseNotes(notes: string | null | undefined): ParsedNotes {
    if (!notes || !notes.trim()) {
      return { farm: null, locality: null, comments: null };
    }

    const match = notes.match(
      /^Establecimiento:\s*(.*?)\s*\|\s*Localidad:\s*(.*?)\.\s*Comentarios:\s*(.*)$/s
    );

    if (!match) {
      return { farm: null, locality: null, comments: notes.trim() };
    }

    const clean = (val: string, emptyLabel: string) => {
      const trimmed = val.trim();
      return !trimmed || trimmed === emptyLabel ? null : trimmed;
    };

    return {
      farm: clean(match[1], 'No especificado'),
      locality: clean(match[2], 'No especificado'),
      comments: clean(match[3], 'Sin comentarios adicionales.')
    };
  }
}
