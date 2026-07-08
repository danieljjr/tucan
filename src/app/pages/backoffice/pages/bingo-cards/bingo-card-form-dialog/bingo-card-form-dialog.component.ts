import { Component, HostListener, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { CommonModule } from '@angular/common';
import { BingoCard, BingoDrawStatus } from 'src/app/models/bingo-card.models';
import { BingoCardService } from 'src/app/core/services/bingo-card.service';
import { TucanModalComponent } from 'src/app/shared/components/tucan-modal/tucan-modal.component';

const COL_DEFS = [
  { letter: 'B', min: 1,  max: 15  },
  { letter: 'I', min: 16, max: 30  },
  { letter: 'N', min: 31, max: 45  },
  { letter: 'G', min: 46, max: 60  },
  { letter: 'O', min: 61, max: 75  },
];

@Component({
  selector: 'app-bingo-card-form-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatIconModule,
    MatTooltipModule,
    MatSelectModule,
    MatFormFieldModule,
    TucanModalComponent,
  ],
  templateUrl: './bingo-card-form-dialog.component.html',
  styleUrls: ['./bingo-card-form-dialog.component.scss'],
})
export class BingoCardFormDialogComponent implements OnInit {
  isEditMode = !!this.data;

  statuses: BingoDrawStatus[] = [];
  loadingStatuses = true;

  styleForm: FormGroup;

  // File uploads
  bgFile: File | null = null;
  bgPreviewUrl: string | null = null;
  freeLogoFile: File | null = null;
  freeLogoUrl: string | null = null;

  // Zoom
  showCardZoom = false;
  showBgZoom   = false;
  showLogoZoom = false;

  // Drag bg position
  bgPosition = { x: 50, y: 0 };
  isDragging  = false;
  private _dragMoved = false;
  private _dragRef   = { mouseX: 0, mouseY: 0, bgX: 50, bgY: 0 };

  readonly colorOptions: { hex: string; label: string }[] = [
    { hex: '#f6c339', label: 'Dorado'  },
    { hex: '#1c8c31', label: 'Verde'   },
    { hex: '#ffffff', label: 'Blanco'  },
    { hex: '#d63031', label: 'Rojo'    },
    { hex: '#e8872a', label: 'Naranja' },
  ];

  readonly colDefs    = COL_DEFS;
  readonly rowIndices = [0, 1, 2, 3, 4];
  readonly colIndices = [0, 1, 2, 3, 4];

  constructor(
    private fb: FormBuilder,
    private dialogRef: MatDialogRef<BingoCardFormDialogComponent>,
    private bingoCardService: BingoCardService,
    @Inject(MAT_DIALOG_DATA) public data: BingoCard | null,
  ) {
    this.styleForm = this.fb.group({
      letterColor:    [this.data?.letterColor    ?? '#f6c339', Validators.required],
      numberColor:    [this.data?.numberColor    ?? '#f6c339', Validators.required],
      cellColor:      [this.data?.cellColor      ?? '#f6c339', Validators.required],
      badgeBgColor:   [this.data?.badgeBgColor   ?? '#063d16', Validators.required],
      badgeTextColor: [this.data?.badgeTextColor ?? '#ffffff', Validators.required],
      statusUuid:     [this.data?.statusUuid     ?? '',        Validators.required],
    });
  }

  ngOnInit(): void {
    if (this.data?.bgImgUrl)              this.bgPreviewUrl  = this.data.bgImgUrl;
    if (this.data?.freeImgUrl)            this.freeLogoUrl   = this.data.freeImgUrl;
    if (this.data?.bgPositionX !== undefined) this.bgPosition.x = this.data.bgPositionX;
    if (this.data?.bgPositionY !== undefined) this.bgPosition.y = this.data.bgPositionY;

    this.bingoCardService.ensureStatuses().subscribe({
      next: (statuses) => {
        this.statuses = statuses;
        // Si edición: mapear nombre de estado → uuid
        if (this.data?.status && !this.data?.statusUuid) {
          const found = statuses.find(
            (s) => s.status?.toLowerCase() === this.data!.status!.toLowerCase()
          );
          if (found) this.styleForm.get('statusUuid')?.setValue(found.uuid);
        }
        this.loadingStatuses = false;
      },
      error: () => { this.loadingStatuses = false; },
    });
  }

  // ── Helpers ───────────────────────────────────────────

  isFree(row: number, col: number): boolean { return row === 2 && col === 2; }

  // ── Color getters (hex raw) ───────────────────────────

  get lc(): string { return this.styleForm.value.letterColor; }
  get nc(): string { return this.styleForm.value.numberColor; }
  get cc(): string { return this.styleForm.value.cellColor; }
  get bbc(): string { return this.styleForm.value.badgeBgColor; }
  get btc(): string { return this.styleForm.value.badgeTextColor; }

  // ── Style getters (drive visual card) ────────────────

  get letterStyle(): Record<string, string> {
    return { color: this.lc, textShadow: `0 1px 4px ${this.lc}88` };
  }
  get numStyle(): Record<string, string> {
    return { color: this.nc };
  }
  get cellStyle(): Record<string, string> {
    return { borderColor: this.cc };
  }
  get gridSectionStyle(): Record<string, string> {
    return { borderColor: this.cc, background: this.cc };
  }
  get titleStyle(): Record<string, string> {
    return { background: this.cc };
  }
  get badgeStyle(): Record<string, string> {
    return { background: this.bbc, color: this.btc };
  }
  get cardBgStyle(): Record<string, string> {
    if (!this.bgPreviewUrl) return {};
    return {
      backgroundImage:    `url(${this.bgPreviewUrl})`,
      backgroundPosition: `${this.bgPosition.x}% ${this.bgPosition.y}%`,
    };
  }

  // ── Drag bg image ─────────────────────────────────────

  startDrag(e: MouseEvent): void {
    if (!this.bgPreviewUrl) return;
    e.preventDefault();
    this.isDragging = true;
    this._dragMoved = false;
    this._dragRef   = { mouseX: e.clientX, mouseY: e.clientY, bgX: this.bgPosition.x, bgY: this.bgPosition.y };
  }

  @HostListener('document:mousemove', ['$event'])
  onDrag(e: MouseEvent): void {
    if (!this.isDragging) return;
    const dx = e.clientX - this._dragRef.mouseX;
    const dy = e.clientY - this._dragRef.mouseY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) this._dragMoved = true;
    this.bgPosition = {
      x: Math.max(0, Math.min(100, this._dragRef.bgX - dx * 0.28)),
      y: Math.max(0, Math.min(100, this._dragRef.bgY - dy * 0.28)),
    };
  }

  @HostListener('document:mouseup')
  stopDrag(): void { this.isDragging = false; }

  onCardClick(): void {
    if (!this._dragMoved) this.showCardZoom = true;
  }

  // ── File uploads ─────────────────────────────────────

  onBgSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.bgFile = file;
    const reader = new FileReader();
    reader.onload = () => (this.bgPreviewUrl = reader.result as string);
    reader.readAsDataURL(file);
  }

  clearBg(): void {
    this.bgFile       = null;
    this.bgPreviewUrl = this.isEditMode ? (this.data?.bgImgUrl ?? null) : null;
  }

  onFreeLogoSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.freeLogoFile = file;
    const reader = new FileReader();
    reader.onload = () => (this.freeLogoUrl = reader.result as string);
    reader.readAsDataURL(file);
  }

  clearFreeLogo(): void {
    this.freeLogoFile = null;
    this.freeLogoUrl  = this.isEditMode ? (this.data?.freeImgUrl ?? null) : null;
  }

  // ── Dialog actions ───────────────────────────────────

  close(): void { this.dialogRef.close(); }

  save(): void {
    if (this.styleForm.invalid) {
      this.styleForm.markAllAsTouched();
      return;
    }

    const v  = this.styleForm.value;
    const fd = new FormData();

    fd.append('letterColor',    v.letterColor);
    fd.append('numberColor',    v.numberColor);
    fd.append('cellColor',      v.cellColor);
    fd.append('badgeBgColor',   v.badgeBgColor);
    fd.append('badgeTextColor', v.badgeTextColor);
    fd.append('status',         v.statusUuid);
    fd.append('bgPositionX',    String(Math.round(this.bgPosition.x)));
    fd.append('bgPositionY',    String(Math.round(this.bgPosition.y)));

    if (this.bgFile)                          fd.append('bgImg',   this.bgFile,       this.bgFile.name);
    if (this.freeLogoFile)                    fd.append('freeImg', this.freeLogoFile, this.freeLogoFile.name);
    if (this.isEditMode && this.data?.uuid)  fd.append('uuid',    this.data.uuid);

    this.dialogRef.close(fd);
  }
}
