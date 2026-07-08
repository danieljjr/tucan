import { Pipe, PipeTransform } from '@angular/core';

/**
 * Formatea una fecha al formato dd/mm/aaaa hh:mm am/pm
 * Acepta string ISO, string "YYYY-MM-DD HH:mm:ss" o Date
 */
@Pipe({ name: 'tucanDate', standalone: true })
export class TucanDatePipe implements PipeTransform {
  transform(value: string | Date | null | undefined): string {
    if (!value) return '—';

    // Normalizar "2026-05-30 19:00:00" → "2026-05-30T19:00:00"
    const normalized = typeof value === 'string'
      ? value.replace(' ', 'T')
      : value;

    const date = new Date(normalized);
    if (isNaN(date.getTime())) return '—';

    const dd   = String(date.getDate()).padStart(2, '0');
    const mm   = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = date.getFullYear();

    let hours   = date.getHours();
    const mins  = String(date.getMinutes()).padStart(2, '0');
    const ampm  = hours >= 12 ? 'PM' : 'AM';
    hours       = hours % 12 || 12;
    const hh    = String(hours).padStart(2, '0');

    return `${dd}/${mm}/${yyyy} ${hh}:${mins} ${ampm}`;
  }
}
