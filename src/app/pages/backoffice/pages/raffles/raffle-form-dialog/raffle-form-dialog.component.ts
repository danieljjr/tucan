import { Component, Inject, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormsModule, FormBuilder, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule, provideNativeDateAdapter } from '@angular/material/core';
import { CommonModule } from '@angular/common';
import { DragDropModule, CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { forkJoin } from 'rxjs';
import { TucanModalComponent } from 'src/app/shared/components/tucan-modal/tucan-modal.component';
import { RaffleService } from 'src/app/core/services/raffle.service';
import { BingoCardService } from 'src/app/core/services/bingo-card.service';
import { BingoCard } from 'src/app/models/bingo-card.models';
import { Raffle, RaffleStatus, RaffleType, WinningType, PrizeEntry, ApiPrizeEntry, BoostingEntry } from 'src/app/models/raffle.models';

@Component({
  selector: 'app-raffle-form-dialog',
  standalone: true,
  providers: [provideNativeDateAdapter()],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTooltipModule,
    MatSlideToggleModule,
    MatDatepickerModule,
    DragDropModule,
    TucanModalComponent,
  ],
  templateUrl: './raffle-form-dialog.component.html',
  styleUrls: ['./raffle-form-dialog.component.scss'],
})
export class RaffleFormDialogComponent implements OnInit {
  isEditMode = !!this.data;
  statuses:     RaffleStatus[] = [];
  winningTypes: WinningType[]  = [];
  raffleTypes:  RaffleType[]   = [];
  bingoDraws:   BingoCard[]    = [];
  loading = true;

  // ── Premios dinámicos ──────────────────────────────────
  prizes: PrizeEntry[] = [];
  newTypeUuid  = '';
  newPrizeVal  = '';
  editingIndex: number | null = null;
  editTypeUuid = '';
  editPrizeVal = '';

  // ── Boosting dinámico ───────────────────────────────────
  boostings: BoostingEntry[] = [];
  newBoostPct = '';
  newBoostQty = '';
  editingBoostIndex: number | null = null;
  editBoostPct = '';
  editBoostQty = '';
  // ───────────────────────────────────────────────────────

  // Imagen
  imgFile:       File   | null = null;
  imgPreviewUrl: string | null = this.data?.imgUrl ?? null;
  showImgZoom = false;

  raffleForm = this.fb.group({
    name:       [this.data?.name ?? '',                                          [Validators.required]],
    cost:       [this.data?.cost ?? 100,                                         [Validators.required, Validators.min(1)]],
    qty:        [this.data?.qty ?? 1,                                            [Validators.required, Validators.min(1)]],
    date:       [this.data?.date ? this.extractDate(this.data.date) : new Date(), [Validators.required]],
    time:       [this.data?.date ? this.extractTime(this.data.date) : this.getCurrentTime(), [Validators.required]],
    statusUuid:    ['',                                [Validators.required]],
    typeUuid:      [this.data?.typeUuid      ?? '',   [Validators.required]],
    bingoDrawUuid: [this.data?.bingoDrawUuid ?? '',   [Validators.required]],
    comission:    [this.data?.comission    ?? null, []],
    changeAmount:  [this.data?.changeAmount  ?? null, []],
    minTime:       [this.data?.minTime       ?? null, []],
    recurrence:    [this.data?.recurrence    ?? false, []],
  });

  prizesError = '';

  constructor(
    private fb: FormBuilder,
    private dialogRef: MatDialogRef<RaffleFormDialogComponent>,
    private raffleService: RaffleService,
    private bingoCardService: BingoCardService,
    @Inject(MAT_DIALOG_DATA) public data: Raffle | null
  ) {}

  ngOnInit(): void {
    forkJoin({
      statuses:     this.raffleService.ensureStatuses(),
      winningTypes: this.raffleService.ensureWinningTypes(),
      raffleTypes:  this.raffleService.ensureRaffleTypes(),
      bingoDraws:   this.bingoCardService.getBingoCards(),
    }).subscribe({
      next: ({ statuses, winningTypes, raffleTypes, bingoDraws }) => {
        this.statuses     = statuses;
        this.winningTypes = winningTypes;
        this.raffleTypes  = raffleTypes;
        this.bingoDraws   = bingoDraws;
        this.prizes    = this.mapApiPrizes(this.data?.prize ?? [], winningTypes);
        this.boostings = this.data?.boosting ? [...this.data.boosting] : [];

        // Resolver statusUuid: puede venir en statusUuid, en status como UUID, o en status como nombre
        let statusUuid = this.data?.statusUuid ?? '';
        if (!statusUuid && this.data?.status) {
          const byUuid = statuses.find((s) => s.uuid === this.data!.status);
          const byName = statuses.find((s) => s.status?.toLowerCase() === this.data!.status!.toLowerCase());
          statusUuid = (byUuid ?? byName)?.uuid ?? '';
        }
        if (statusUuid) this.raffleForm.get('statusUuid')?.setValue(statusUuid);

        // Mapear type nombre → uuid
        if (this.data?.type) {
          const found = raffleTypes.find(
            (rt) => rt.type?.toLowerCase() === this.data!.type!.toLowerCase()
          );
          if (found) this.raffleForm.get('typeUuid')?.setValue(found.uuid);
        }

        this.loading = false;
      },
      error: () => (this.loading = false),
    });
  }

  // ── Helpers ────────────────────────────────────────────

  /** Convierte los prizes del API (con `type` nombre) a PrizeEntry (con uuid). */
  private mapApiPrizes(apiPrizes: ApiPrizeEntry[], types: WinningType[]): PrizeEntry[] {
    return apiPrizes
      .sort((a, b) => a.order - b.order)
      .map((p) => ({
        winningTypeUuid: types.find((wt) => wt.winningtype === p.type)?.uuid ?? '',
        prize: p.prize,
      }))
      .filter((p) => p.winningTypeUuid); // descartar si no se encontró el tipo
  }

  getTypeName(uuid: string): string {
    return this.winningTypes.find((wt) => wt.uuid === uuid)?.winningtype ?? uuid;
  }

  availableTypes(): WinningType[] {
    return this.winningTypes;
  }

  // ── CRUD premios ───────────────────────────────────────

  addPrize(): void {
    if (!this.newTypeUuid || !this.newPrizeVal.trim()) return;
    this.prizes.push({ winningTypeUuid: this.newTypeUuid, prize: this.newPrizeVal.trim() });
    this.newTypeUuid = '';
    this.newPrizeVal = '';
    this.prizesError = '';
  }

  startEdit(index: number): void {
    this.editingIndex = index;
    this.editTypeUuid = this.prizes[index].winningTypeUuid;
    this.editPrizeVal = this.prizes[index].prize;
  }

  saveEdit(): void {
    if (this.editingIndex === null || !this.editTypeUuid || !this.editPrizeVal.trim()) return;
    this.prizes[this.editingIndex] = {
      winningTypeUuid: this.editTypeUuid,
      prize:           this.editPrizeVal.trim(),
    };
    this.cancelEdit();
  }

  cancelEdit(): void {
    this.editingIndex = null;
    this.editTypeUuid = '';
    this.editPrizeVal = '';
  }

  removePrize(index: number): void {
    if (this.editingIndex === index) this.cancelEdit();
    this.prizes.splice(index, 1);
  }

  dropPrize(event: CdkDragDrop<PrizeEntry[]>): void {
    moveItemInArray(this.prizes, event.previousIndex, event.currentIndex);
    if (this.editingIndex !== null) this.cancelEdit();
  }

  // ── CRUD boosting ──────────────────────────────────────

  addBoosting(): void {
    const pct = Number(this.newBoostPct);
    const qty = Number(this.newBoostQty);
    if (!pct || !qty) return;
    this.boostings.push({ percentage: pct, qty });
    this.newBoostPct = '';
    this.newBoostQty = '';
  }

  startEditBoosting(index: number): void {
    this.editingBoostIndex = index;
    this.editBoostPct = String(this.boostings[index].percentage);
    this.editBoostQty = String(this.boostings[index].qty);
  }

  saveEditBoosting(): void {
    if (this.editingBoostIndex === null) return;
    const pct = Number(this.editBoostPct);
    const qty = Number(this.editBoostQty);
    if (!pct || !qty) return;
    this.boostings[this.editingBoostIndex] = { percentage: pct, qty };
    this.cancelEditBoosting();
  }

  cancelEditBoosting(): void {
    this.editingBoostIndex = null;
    this.editBoostPct = '';
    this.editBoostQty = '';
  }

  removeBoosting(index: number): void {
    if (this.editingBoostIndex === index) this.cancelEditBoosting();
    this.boostings.splice(index, 1);
  }

  // ── Imagen ─────────────────────────────────────────────

  onImgSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.imgFile = file;
    const reader = new FileReader();
    reader.onload = (e) => (this.imgPreviewUrl = e.target?.result as string);
    reader.readAsDataURL(file);
  }

  removeImg(): void {
    this.imgFile      = null;
    this.imgPreviewUrl = null;
  }

  // ── Modal ──────────────────────────────────────────────

  close(): void {
    this.dialogRef.close();
  }

  save(): void {
    if (this.raffleForm.invalid) {
      this.raffleForm.markAllAsTouched();
      return;
    }
    if (!this.prizes.length) {
      this.prizesError = 'Agregá al menos un premio.';
      return;
    }

    const value = this.raffleForm.value;
    const fd    = new FormData();

    if (this.isEditMode) fd.append('uuid', this.data!.uuid);

    fd.append('name',          value.name!);
    fd.append('cost',          String(Number(value.cost)));
    fd.append('qty',           String(Number(value.qty)));
    fd.append('date',          this.buildDateTime(value.date as Date, value.time!));
    fd.append('status',        value.statusUuid!);
    fd.append('type',          value.typeUuid!);
    fd.append('bingoDrawUuid', value.bingoDrawUuid!);
    fd.append('prize', JSON.stringify(
      this.prizes.map((p, i) => ({ prize: p.prize, order: i + 1, type: p.winningTypeUuid }))
    ));
    if (this.boostings.length)       fd.append('boosting',      JSON.stringify(this.boostings));
    if (value.comission != null)    fd.append('comission',    String(Number(value.comission)));
    if (value.changeAmount != null)  fd.append('changeAmount',  String(Number(value.changeAmount)));
    if (value.minTime != null)       fd.append('minTime',       String(Number(value.minTime)));
    fd.append('recurrence', String(!!value.recurrence));

    if (this.imgFile) fd.append('fileData', this.imgFile);

    this.dialogRef.close(fd);
  }

  onlyNumbers(event: Event, controlName: string): void {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/[^0-9]/g, '');
    this.raffleForm.get(controlName)?.setValue(Number(input.value), { emitEvent: false });
  }

  /** "2026-05-30 19:00:00" → Date object */
  private extractDate(dateStr: string): Date {
    return new Date(dateStr.replace(' ', 'T'));
  }

  /** "2026-05-30 19:00:00" → "19:00" */
  private extractTime(dateStr: string): string {
    return dateStr.substring(11, 16);
  }

  /** Hora actual "HH:mm" */
  private getCurrentTime(): string {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  /** Date + "HH:mm" → "YYYY-MM-DD HH:mm:00" para el BE */
  private buildDateTime(date: Date, time: string): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const t = time || '00:00';
    return `${y}-${m}-${d} ${t}:00`;
  }
}
