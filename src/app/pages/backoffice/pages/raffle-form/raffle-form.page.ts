import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule, provideNativeDateAdapter } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { DragDropModule, CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { forkJoin } from 'rxjs';

import { RaffleService } from 'src/app/core/services/raffle.service';
import { BingoCardService } from 'src/app/core/services/bingo-card.service';
import { ToastService } from 'src/app/core/services/toast.service';
import { BingoCard } from 'src/app/models/bingo-card.models';
import {
  Raffle, RaffleStatus, RaffleType, WinningType,
  PrizeEntry, ApiPrizeEntry, BoostingEntry,
} from 'src/app/models/raffle.models';

@Component({
  selector: 'app-raffle-form',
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
    MatNativeDateModule,
    MatProgressSpinnerModule,
    DragDropModule,
  ],
  templateUrl: './raffle-form.page.html',
  styleUrls: ['./raffle-form.page.scss'],
})
export class RaffleFormPage implements OnInit {

  isEditMode = false;
  raffle: Raffle | null = null;

  statuses:     RaffleStatus[] = [];
  winningTypes: WinningType[]  = [];
  raffleTypes:  RaffleType[]   = [];
  bingoDraws:   BingoCard[]    = [];
  loading  = true;
  saving   = false;
  error    = '';

  // ── Premios dinámicos ──────────────────────────────────
  prizes: PrizeEntry[] = [];
  newTypeUuid  = '';
  newPrizeVal  = '';
  editingIndex: number | null = null;
  editTypeUuid = '';
  editPrizeVal = '';
  prizesError  = '';

  // ── Boosting dinámico ──────────────────────────────────
  boostings: BoostingEntry[] = [];
  newBoostPct = '';
  newBoostQty = '';
  editingBoostIndex: number | null = null;
  editBoostPct = '';
  editBoostQty = '';

  // ── Cartón picker ──────────────────────────────────────
  showCardPicker     = false;
  selectedCard:      BingoCard | null = null;   // cartón confirmado
  pickerTempCard:    BingoCard | null = null;   // selección temporal dentro del modal
  zoomedPickerCard:  BingoCard | null = null;   // zoom dentro del modal

  // ── Imagen ─────────────────────────────────────────────
  imgFile:       File   | null = null;
  imgPreviewUrl: string | null = null;
  showImgZoom = false;

  raffleForm = this.fb.group({
    name:          ['',    [Validators.required]],
    cost:          [100,   [Validators.required, Validators.min(1)]],
    qty:           [1,     [Validators.required, Validators.min(1)]],
    date:          [new Date(), [Validators.required]],
    time:          [this.getCurrentTime(), [Validators.required]],
    statusUuid:    ['',   [Validators.required]],
    typeUuid:      ['',   [Validators.required]],
    bingoDrawUuid: ['',   [Validators.required]],
    comission:    [null as number | null, []],
    changeAmount:  [null as number | null, []],
    minTime:       [null as number | null, []],
    recurrence:    [false, []],
  });

  constructor(
    private fb: FormBuilder,
    private raffleService: RaffleService,
    private bingoCardService: BingoCardService,
    private router: Router,
    private toast: ToastService,
  ) {}

  ngOnInit(): void {
    // Recibir sorteo desde navigation state (edición) o null (nuevo)
    this.raffle     = history.state?.raffle ?? null;
    this.isEditMode = !!this.raffle;

    // Precargar imagen si edición
    this.imgPreviewUrl = this.raffle?.imgUrl ?? null;

    // Prerellenar formulario si edición
    if (this.raffle) {
      // `type` en la respuesta viene como UUID directamente
      const typeUuid = this.raffle.typeUuid ?? this.raffle.type ?? '';

      this.raffleForm.patchValue({
        name:          this.raffle.name          ?? '',
        cost:          this.raffle.cost          ?? 100,
        qty:           this.raffle.qty           ?? 1,
        date:          this.raffle.date ? this.extractDate(this.raffle.date) : new Date(),
        time:          this.raffle.date ? this.extractTime(this.raffle.date) : this.getCurrentTime(),
        typeUuid,
        bingoDrawUuid: this.raffle.bingoDrawUuid ?? '',
        comission:    this.raffle.comission    ?? null,
        changeAmount:  this.raffle.changeAmount  ?? null,
        minTime:       this.raffle.minTime       ?? null,
        recurrence:    this.raffle.recurrence    ?? false,
      });
    }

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
        this.prizes    = this.mapApiPrizes(this.raffle?.prize ?? [], winningTypes);
        this.boostings = this.raffle?.boosting ? [...this.raffle.boosting] : [];

        // Pre-seleccionar cartón en modo edición
        if (this.raffle?.bingoDrawUuid) {
          this.selectedCard = bingoDraws.find(c => c.uuid === this.raffle!.bingoDrawUuid) ?? null;
        }

        // Resolver statusUuid: `status` en la respuesta viene como UUID
        if (this.raffle) {
          const rawStatus = this.raffle.statusUuid ?? this.raffle.status ?? '';
          const byUuid = statuses.find((s) => s.uuid === rawStatus);
          const byName = statuses.find((s) => s.status?.toLowerCase() === rawStatus.toLowerCase());
          const statusUuid = (byUuid ?? byName)?.uuid ?? rawStatus;
          if (statusUuid) this.raffleForm.get('statusUuid')?.setValue(statusUuid);

          // typeUuid ya fue seteado en patchValue (type viene como UUID directo),
          // pero si no matchea en el catálogo, intentamos también por nombre
          const currentTypeUuid = this.raffleForm.get('typeUuid')?.value ?? '';
          const typeInCatalog = raffleTypes.find((rt) => rt.uuid === currentTypeUuid);
          if (!typeInCatalog && currentTypeUuid) {
            const byName2 = raffleTypes.find(
              (rt) => rt.type?.toLowerCase() === currentTypeUuid.toLowerCase()
            );
            if (byName2) this.raffleForm.get('typeUuid')?.setValue(byName2.uuid);
          }
        }

        this.loading = false;
      },
      error: () => {
        this.toast.error('Error al cargar los datos del sorteo.');
        this.loading = false;
      },
    });
  }

  // ── Helpers ────────────────────────────────────────────

  private mapApiPrizes(apiPrizes: ApiPrizeEntry[], types: WinningType[]): PrizeEntry[] {
    return apiPrizes
      .sort((a, b) => a.order - b.order)
      .map((p) => ({
        // `p.type` puede venir como UUID o como nombre — probamos las dos opciones
        winningTypeUuid: (
          types.find((wt) => wt.uuid === p.type) ??
          types.find((wt) => wt.winningtype === p.type)
        )?.uuid ?? '',
        prize: p.prize,
      }))
      .filter((p) => p.winningTypeUuid);
  }

  getTypeName(uuid: string): string {
    return this.winningTypes.find((wt) => wt.uuid === uuid)?.winningtype ?? uuid;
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

  // ── Cartón picker ──────────────────────────────────────

  openCardPicker(): void {
    this.pickerTempCard   = this.selectedCard;
    this.zoomedPickerCard = null;
    this.showCardPicker   = true;
  }

  selectPickerCard(card: BingoCard): void {
    this.pickerTempCard = card;
  }

  zoomPickerCard(card: BingoCard, event: Event): void {
    event.stopPropagation();
    this.zoomedPickerCard = card;
  }

  confirmCardSelection(): void {
    if (!this.pickerTempCard) return;
    this.selectedCard = this.pickerTempCard;
    this.raffleForm.get('bingoDrawUuid')?.setValue(this.selectedCard.uuid);
    this.showCardPicker = false;
  }

  cancelCardPicker(): void {
    this.showCardPicker   = false;
    this.zoomedPickerCard = null;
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
    this.imgFile       = null;
    this.imgPreviewUrl = null;
  }

  // ── Guardar ────────────────────────────────────────────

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

    if (this.isEditMode) fd.append('uuid', this.raffle!.uuid);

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
    if (this.boostings.length)      fd.append('boosting',      JSON.stringify(this.boostings));
    if (value.comission != null)   fd.append('comission',    String(Number(value.comission)));
    if (value.changeAmount != null) fd.append('changeAmount',  String(Number(value.changeAmount)));
    if (value.minTime != null)      fd.append('minTime',       String(Number(value.minTime)));
    fd.append('recurrence', String(!!value.recurrence));

    if (this.imgFile) fd.append('fileData', this.imgFile);

    this.saving = true;
    this.error  = '';

    const request$ = this.isEditMode
      ? this.raffleService.updateRaffle(fd)
      : this.raffleService.createRaffle(fd);

    request$.subscribe({
      next: () => {
        this.toast.success(this.isEditMode ? 'Sorteo actualizado.' : 'Sorteo creado exitosamente.');
        this.router.navigate(['/backoffice/sorteos']);
      },
      error: () => {
        this.toast.error(`Error al ${this.isEditMode ? 'actualizar' : 'crear'} el sorteo.`);
        this.saving = false;
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/backoffice/sorteos']);
  }

  /** Auto-formatea la hora a "hh:mm AM/PM" al salir del campo */
  normalizeTime(): void {
    const raw = (this.raffleForm.get('time')?.value ?? '').trim();
    if (!raw) return;

    // Ya está en formato AM/PM → no tocar
    if (/^\d{1,2}:\d{2}\s*(AM|PM)$/i.test(raw)) {
      const normalized = raw.replace(/\s*(AM|PM)$/i, (_, m) => ` ${m.toUpperCase()}`);
      this.raffleForm.get('time')?.setValue(normalized, { emitEvent: false });
      return;
    }

    // Formato 24h "HH:mm" → convertir
    const match24 = raw.match(/^(\d{1,2}):(\d{2})$/);
    if (match24) {
      this.raffleForm.get('time')?.setValue(this.to12h(raw), { emitEvent: false });
    }
  }

  onlyNumbers(event: Event, controlName: string): void {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/[^0-9]/g, '');
    this.raffleForm.get(controlName)?.setValue(Number(input.value), { emitEvent: false });
  }

  private extractDate(dateStr: string): Date {
    return new Date(dateStr.replace(' ', 'T'));
  }

  private extractTime(dateStr: string): string {
    // API devuelve "HH:mm" (24h) → convertir a "hh:mm AM/PM"
    const raw = dateStr.substring(11, 16);
    return this.to12h(raw);
  }

  private getCurrentTime(): string {
    const now = new Date();
    const raw = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return this.to12h(raw);
  }

  /** Convierte "HH:mm" → "hh:mm AM/PM" */
  private to12h(raw: string): string {
    const [hStr, mStr] = raw.split(':');
    const h    = Number(hStr);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12  = (h % 12) || 12;
    return `${String(h12).padStart(2, '0')}:${mStr} ${ampm}`;
  }

  private buildDateTime(date: Date, time: string): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');

    // Parsear "hh:mm AM/PM" → "HH:mm"
    let hh = '00', mm = '00';
    const match = time?.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (match) {
      let h = parseInt(match[1], 10);
      mm = match[2];
      const meridiem = match[3].toUpperCase();
      if (meridiem === 'PM' && h !== 12) h += 12;
      if (meridiem === 'AM' && h === 12) h  = 0;
      hh = String(h).padStart(2, '0');
    } else if (time?.match(/^\d{1,2}:\d{2}$/)) {
      // Fallback: si por alguna razón llega en 24h
      hh = time.split(':')[0].padStart(2, '0');
      mm = time.split(':')[1];
    }

    return `${y}-${m}-${d} ${hh}:${mm}:00`;
  }
}
