import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { TucanConfirmDialogComponent } from '../tucan-confirm-dialog/tucan-confirm-dialog.component';

export interface NumberPickerData {
  drawnNumbers: number[];
}

@Component({
  selector: 'app-number-picker-dialog',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './number-picker-dialog.component.html',
  styleUrls: ['./number-picker-dialog.component.scss'],
})
export class NumberPickerDialogComponent {
  numbers = Array.from({ length: 75 }, (_, i) => i);
  format(n: number): string { return n < 10 ? '0' + n : String(n); }
  selected: number | null = null;

  constructor(
    private dialogRef: MatDialogRef<NumberPickerDialogComponent>,
    private dialog: MatDialog,
    @Inject(MAT_DIALOG_DATA) public data: NumberPickerData,
  ) {}

  isDrawn(n: number): boolean {
    return this.data.drawnNumbers.includes(n);
  }

  pick(n: number): void {
    if (this.isDrawn(n)) return;
    this.selected = this.selected === n ? null : n;
  }

  ingresar(): void {
    if (this.selected === null) return;
    const num = this.selected;
    this.dialog.open(TucanConfirmDialogComponent, {
      panelClass: 'tucan-confirm-panel',
      data: {
        title: 'Confirmar número',
        body: `¿Confirmar el ingreso del número <strong>${num}</strong>?`,
        confirmLabel: 'Ingresar',
      },
    }).afterClosed().subscribe((confirmed) => {
      if (confirmed) this.dialogRef.close(num);
    });
  }

  cancel(): void {
    this.dialogRef.close(null);
  }
}
