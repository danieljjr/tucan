import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';

import { forkJoin, Observable } from 'rxjs';

import { RaffleService } from 'src/app/core/services/raffle.service';
import { BingoService } from 'src/app/core/services/bingo.service';
import { TucanDatePipe } from 'src/app/shared/pipes/tucan-date.pipe';
import { AuthService } from 'src/app/core/services/auth';
import { Raffle, WinningType } from 'src/app/models/raffle.models';
import { ToastService } from 'src/app/core/services/toast.service';
import { AdminUser } from 'src/app/models/user.models';

@Component({
  selector: 'app-assign-raffle',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    MatProgressSpinnerModule,
    TucanDatePipe,
  ],
  templateUrl: './assign-raffle.page.html',
  styleUrls: ['./assign-raffle.page.scss'],
})
export class AssignRafflePage implements OnInit {
  @ViewChild('sliderRef') sliderRef!: ElementRef<HTMLDivElement>;

  // ── Datos del cliente recibido por navigation state ───
  client: AdminUser | null = null;

  // ── Monedas del cajero logueado ───────────────────────
  cashierCoins = 0;

  // ── Sorteos ───────────────────────────────────────────
  raffles: Raffle[] = [];
  selectedRaffle: Raffle | null = null;
  loadingRaffles = false;
  error = '';

  // ── Tipos de premio ───────────────────────────────────
  winningTypes: WinningType[] = [];

  // ── Asignaciones: raffleUuid → qty ────────────────────
  assignments: Record<string, number> = {};
  // ── Cambios de cartón: raffleUuid → qty ───────────────
  changes: Record<string, number> = {};
  assigning = false;

  // ── Drag to scroll ────────────────────────────────────
  private isDragging  = false;
  private dragStartX  = 0;
  private scrollStart = 0;
  private dragMoved   = false;

  constructor(
    private raffleService: RaffleService,
    private bingoService: BingoService,
    private authService: AuthService,
    private router: Router,
    private toast: ToastService,
  ) {}

  ngOnInit(): void {
    // Monedas del cajero logueado
    this.cashierCoins = this.authService.getUser()?.coins ?? 0;

    // Recibir cliente desde navigation state
    this.client = history.state?.client ?? null;

    if (!this.client) {
      this.router.navigate(['/backoffice/clientes']);
      return;
    }

    this.raffleService.ensureWinningTypes().subscribe({
      next: (types) => (this.winningTypes = types),
      error: () => {},
    });

    this.loadRaffles();
  }

  loadRaffles(): void {
    this.loadingRaffles = true;
    this.raffleService.getRaffles().subscribe({
      next: (raffles) => {
        this.raffles        = raffles;
        this.loadingRaffles = false;
      },
      error: () => {
        this.toast.error('Error al cargar los sorteos.');
        this.loadingRaffles = false;
      },
    });
  }

  // ── Selección de sorteo ───────────────────────────────
  selectRaffle(raffle: Raffle): void {
    this.selectedRaffle = this.selectedRaffle?.uuid === raffle.uuid ? null : raffle;
  }

  // ── Tipos de premio ───────────────────────────────────
  resolveWinningType(value: string): string {
    const byUuid = this.winningTypes.find((wt) => wt.uuid === value);
    if (byUuid) return byUuid.winningtype;
    // Si ya viene como nombre, devolverlo tal cual
    return value ?? '—';
  }

  // ── Asignaciones ──────────────────────────────────────
  getQty(raffleUuid: string): number {
    return this.assignments[raffleUuid] ?? 0;
  }

  setQty(raffleUuid: string, value: number): void {
    const qty = Math.max(0, Math.floor(value || 0));
    if (qty === 0) {
      delete this.assignments[raffleUuid];
    } else {
      this.assignments[raffleUuid] = qty;
    }
  }

  getCost(raffle: Raffle): number {
    return this.getQty(raffle.uuid) * (raffle.cost ?? 0);
  }

  // ── Cambios de cartón (costo = changeAmount × qty) ────
  getChangeQty(raffleUuid: string): number {
    return this.changes[raffleUuid] ?? 0;
  }

  setChangeQty(raffleUuid: string, value: number): void {
    const qty = Math.max(0, Math.floor(value || 0));
    if (qty === 0) {
      delete this.changes[raffleUuid];
    } else {
      this.changes[raffleUuid] = qty;
    }
  }

  getChangeCost(raffle: Raffle): number {
    return this.getChangeQty(raffle.uuid) * (raffle.changeAmount ?? 0);
  }

  get totalCost(): number {
    return this.raffles.reduce(
      (sum, r) => sum + this.getCost(r) + this.getChangeCost(r),
      0,
    );
  }

  get exceedsCoins(): boolean {
    return this.totalCost > this.cashierCoins;
  }

  exceedsForRaffle(raffle: Raffle): boolean {
    return this.totalCost > this.cashierCoins;
  }

  get hasAssignments(): boolean {
    const hasAny =
      Object.keys(this.assignments).length > 0 ||
      Object.keys(this.changes).length > 0;
    return hasAny && !this.exceedsCoins;
  }

  assignRaffles(): void {
    if (!this.client || !this.hasAssignments || this.assigning) return;

    const customerUuid = this.client.uuid;

    const bingoDraws = Object.entries(this.assignments)
      .filter(([, qty]) => qty > 0)
      .map(([raffleUuid, qty]) => {
        const raffle = this.raffles.find((r) => r.uuid === raffleUuid)!;
        return {
          raffleUuid,
          qty,
          amount: qty * (raffle.cost ?? 0),
        };
      });

    // Cambios de cartón (una petición por sorteo con qty > 0)
    const changeReqs = Object.entries(this.changes)
      .filter(([, qty]) => qty > 0)
      .map(([raffleUuid, qty]) =>
        this.bingoService.getChangeBingo(customerUuid, raffleUuid, qty),
      );

    this.assigning = true;
    this.error     = '';

    const onSuccess = () => {
      this.assigning = false;
      this.toast.success('Sorteos asignados exitosamente.');
      this.router.navigate(['/backoffice/clientes']);
    };
    const onError = (err: any) => {
      this.assigning = false;
      this.toast.error(err?.error?.message ?? 'Error al asignar sorteos. Intente nuevamente.');
    };

    // Caso normal: solo cartones → misma llamada de siempre, sin forkJoin
    if (bingoDraws.length && !changeReqs.length) {
      this.raffleService
        .assignBingo({ customerUuid, bingoRaffles: bingoDraws })
        .subscribe({ next: onSuccess, error: onError });
      return;
    }

    // Con cambios (con o sin cartones): combinar todas las peticiones
    const requests: Observable<void>[] = [...changeReqs];
    if (bingoDraws.length) {
      requests.unshift(
        this.raffleService.assignBingo({ customerUuid, bingoRaffles: bingoDraws }),
      );
    }

    if (!requests.length) { this.assigning = false; return; }

    forkJoin(requests).subscribe({ next: onSuccess, error: onError });
  }

  // ── Drag to scroll ────────────────────────────────────
  onSliderMouseDown(e: MouseEvent): void {
    this.isDragging  = true;
    this.dragMoved   = false;
    this.dragStartX  = e.pageX;
    this.scrollStart = this.sliderRef.nativeElement.scrollLeft;
  }

  onSliderMouseMove(e: MouseEvent): void {
    if (!this.isDragging) return;
    const diff = e.pageX - this.dragStartX;
    if (Math.abs(diff) > 4) this.dragMoved = true;
    this.sliderRef.nativeElement.scrollLeft = this.scrollStart - diff;
  }

  onSliderMouseUp(): void    { this.isDragging = false; }
  onSliderMouseLeave(): void { this.isDragging = false; }

  onSlideClick(raffle: Raffle): void {
    if (this.dragMoved) return;
    this.selectRaffle(raffle);
  }
}
