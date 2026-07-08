import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';

export interface ConfirmDialogData {
  message?: string;
  title?: string;
  body?: string;
  confirmLabel?: string;
}

@Component({
  selector: 'app-tucan-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './tucan-confirm-dialog.component.html',
  styleUrls: ['./tucan-confirm-dialog.component.scss'],
})
export class TucanConfirmDialogComponent {
  constructor(
    private dialogRef: MatDialogRef<TucanConfirmDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmDialogData,
  ) {}

  confirm(): void { this.dialogRef.close(true); }
  cancel(): void  { this.dialogRef.close(false); }
}
