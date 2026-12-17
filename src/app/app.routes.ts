import { Routes } from '@angular/router';

import { SeedListComponent } from './seed-list/seed-list.component';
import { SeedFormComponent } from './seed-form/seed-form.component';

import { CustomerListComponent } from './features/customer/components/customer-list/customer-list.component';
import { CustomerFormComponent } from './features/customer/components/customer-form/customer-form.component';

import { QuoteComponent } from './features/quote/quote.component';
import { QuoteListComponent } from './quote-list/quote-list.component';

export const routes: Routes = [
  // Direct seed-edit URL; the admin panel links to the canonical route below.
  { path: 'semillas/:id/edit', component: SeedFormComponent },

  // Public seed view
  { path: '', redirectTo: '/semillas', pathMatch: 'full' },
  { path: 'semillas', component: SeedListComponent },
  { path: 'semilla/:cultivo', component: SeedListComponent },

  // Seed administration
  { path: 'admin/panel/catalogo', component: SeedListComponent },
  { path: 'admin/panel/fichas', component: SeedListComponent },
  { path: 'admin/panel/new', component: SeedFormComponent },
  { path: 'admin/panel/:id/edit', component: SeedFormComponent },
  { path: 'admin/panel', component: SeedListComponent, pathMatch: 'full' },

  // Alias: /semillas/admin/panel -> /admin/panel
  { path: 'semillas/admin/panel', redirectTo: '/admin/panel', pathMatch: 'full' },
  { path: 'semillas/admin/panel/:rest', redirectTo: '/admin/panel/:rest' },

  // Customers module
  { path: 'admin/panel/clientes', component: CustomerListComponent },
  { path: 'admin/panel/clientes/form', component: CustomerFormComponent },

  // Quotes administration
  { path: 'admin/panel/cotizaciones', component: QuoteListComponent },

  // Public Quote Request
  { path: 'cotizacion', component: QuoteComponent },

  { path: '**', redirectTo: '/semillas' },
];