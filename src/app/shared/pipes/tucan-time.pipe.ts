import { Pipe, PipeTransform } from '@angular/core';

/**
 * Convierte un string "HH:mm" (24h) → "hh:mm AM/PM" (12h)
 * Acepta también "HH:mm:ss"
 */
@Pipe({ name: 'tucanTime', standalone: true })
export class TucanTimePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return '';

    // Acepta "HH:mm" o "HH:mm:ss"
    const match = value.match(/^(\d{1,2}):(\d{2})/);
    if (!match) return value;

    const h    = Number(match[1]);
    const mins = match[2];
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12  = (h % 12) || 12;

    return `${String(h12).padStart(2, '0')}:${mins} ${ampm}`;
  }
}
