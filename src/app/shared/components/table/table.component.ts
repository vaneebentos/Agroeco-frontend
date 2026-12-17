import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface TableColumn {
  field: string;
  title: string;
  formatter?: (value: any, row?: any) => string;
}

@Component({
  selector: 'app-table',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './table.component.html',
  styleUrl: './table.component.css'
})
export class TableComponent {

  @Input() columns: TableColumn[] = [];
  @Input() data: any[] = [];

  @Output() edit = new EventEmitter<any>();
  @Output() remove = new EventEmitter<any>();

  getCellValue(row: any, column: TableColumn): string {
    const value = row[column.field];
    const formatted = column.formatter ? column.formatter(value, row) : value;

    if (formatted === null || formatted === undefined || formatted === '') {
      return '-';
    }

    return String(formatted);
  }

}
