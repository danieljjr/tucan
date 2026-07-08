import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { RaffleService } from 'src/app/core/services/raffle.service';
import { ApiPrizeEntry, Raffle, RaffleStatus, WinningType } from 'src/app/models/raffle.models';
import { TucanConfirmDialogComponent } from 'src/app/shared/components/tucan-confirm-dialog/tucan-confirm-dialog.component';
import { NumberPickerDialogComponent } from 'src/app/shared/components/number-picker-dialog/number-picker-dialog.component';

export type GameState = 'live' | 'paused' | 'closed';

@Component({
  selector: 'app-game-console',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './game-console.page.html',
  styleUrls: ['./game-console.page.scss'],
})
export class GameConsolePage implements OnInit, OnDestroy {
  raffle: Raffle | null = null;
  loading = true;

  state: GameState = 'live';
  drawnNumbers: number[] = [];
  purchaseEnabled = false;
  pendingRemove: number | null = null;

  readonly PURCHASE_DURATION = 5 * 60; // seconds
  purchaseSecondsLeft = 0;
  private purchaseInterval: ReturnType<typeof setInterval> | null = null;

  liveSeconds = 0;
  private liveInterval: ReturnType<typeof setInterval> | null = null;

  private statuses: RaffleStatus[] = [];
  private winningTypes: WinningType[] = [];

  /** Premio elegido en la consola al iniciar el sorteo */
  activePrize: ApiPrizeEntry | null = null;

  constructor(
    private route:      ActivatedRoute,
    private router:     Router,
    private raffleSvc:  RaffleService,
    private dialog:     MatDialog,
  ) {
    this.activePrize = this.router.getCurrentNavigation()?.extras?.state?.['prize'] ?? null;
  }

  ngOnInit(): void {
    this.raffleSvc.ensureStatuses().subscribe({ next: (s) => (this.statuses = s) });
    this.raffleSvc.ensureWinningTypes().subscribe({ next: (wt) => (this.winningTypes = wt) });

    const uuid = this.route.snapshot.paramMap.get('raffleUuid') ?? '';
    this.raffleSvc.getRaffles().subscribe({
      next: (list) => {
        this.raffle  = list.find(r => r.uuid === uuid) ?? null;
        this.loading = false;
        this.startLiveTimer();
      },
      error: () => { this.loading = false; },
    });
  }

  /** Resuelve el UUID de un status por coincidencia de nombre */
  private statusUuid(...matches: string[]): string | null {
    const found = this.statuses.find(s => {
      const name = s.status.toLowerCase();
      return matches.some(m => name.includes(m));
    });
    return found?.uuid ?? null;
  }

  /** Cambia el estado del sorteo vía /raffle/update-state */
  private updateState(statusUuid: string | null, onSuccess?: () => void): void {
    if (!statusUuid || !this.raffle) return;
    this.raffleSvc.updateState({
      status:          statusUuid,
      raffleUuid:      this.raffle.uuid,
      winningTypeUuid: this.currentPrize?.type,
    }).subscribe({ next: onSuccess });
  }

  get isLive():   boolean { return this.state === 'live'; }
  get isPaused(): boolean { return this.state === 'paused'; }
  get isClosed(): boolean { return this.state === 'closed'; }
  get lastNumber(): number | null {
    return this.drawnNumbers.length ? this.drawnNumbers[this.drawnNumbers.length - 1] : null;
  }

  get purchaseTimeLabel(): string {
    const m = Math.floor(this.purchaseSecondsLeft / 60);
    const s = this.purchaseSecondsLeft % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  get liveTimeLabel(): string {
    const h = Math.floor(this.liveSeconds / 3600);
    const m = Math.floor((this.liveSeconds % 3600) / 60);
    const s = this.liveSeconds % 60;
    const mm = m.toString().padStart(2, '0');
    const ss = s.toString().padStart(2, '0');
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  pause(): void {
    this.updateState(this.statusUuid('pausa'));
    this.state = 'paused';
    this.stopPurchaseTimer();
  }

  resume(): void {
    this.updateState(this.statusUuid('vivo'));
    this.state = 'live';
  }

  togglePurchase(): void {
    if (this.purchaseEnabled) {
      this.stopPurchaseTimer();
    } else {
      this.startPurchaseTimer();
    }
  }

  private startPurchaseTimer(): void {
    this.purchaseEnabled    = true;
    this.purchaseSecondsLeft = this.PURCHASE_DURATION;
    this.purchaseInterval   = setInterval(() => {
      this.purchaseSecondsLeft--;
      if (this.purchaseSecondsLeft <= 0) this.stopPurchaseTimer();
    }, 1000);
  }

  private stopPurchaseTimer(): void {
    this.purchaseEnabled = false;
    this.purchaseSecondsLeft = 0;
    if (this.purchaseInterval) {
      clearInterval(this.purchaseInterval);
      this.purchaseInterval = null;
    }
  }

  private startLiveTimer(): void {
    if (this.liveInterval) return;
    this.liveInterval = setInterval(() => { this.liveSeconds++; }, 1000);
  }

  private stopLiveTimer(): void {
    if (this.liveInterval) {
      clearInterval(this.liveInterval);
      this.liveInterval = null;
    }
  }

  ngOnDestroy(): void {
    this.stopPurchaseTimer();
    this.stopLiveTimer();
  }

  closeRaffle(): void {
    this.dialog.open(TucanConfirmDialogComponent, {
      panelClass: 'tucan-confirm-panel',
      data: {
        title:        'Cerrar sorteo',
        body:         '¿Está seguro de <strong>cerrar</strong> el sorteo? Esta acción no se puede deshacer.',
        confirmLabel: 'Cerrar',
      },
    }).afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.updateState(this.statusUuid('realizado'));
      this.state = 'closed';
      this.stopLiveTimer();
    });
  }

  /** Premio en juego: el elegido en la consola, o el último por order */
  get currentPrize(): ApiPrizeEntry | undefined {
    if (this.activePrize) return this.activePrize;
    const prizes = [...(this.raffle?.prize ?? [])].sort((a, b) => a.order - b.order);
    return prizes[prizes.length - 1];
  }

  get currentPrizeTypeName(): string {
    const uuid = this.currentPrize?.type ?? '';
    return this.winningTypes.find(w => w.uuid === uuid)?.winningtype ?? '';
  }

  private get currentPrizeId(): number | undefined {
    return this.currentPrize?.id;
  }

  removeNumber(n: number): void {
    this.pendingRemove = n;
    this.dialog.open(TucanConfirmDialogComponent, {
      panelClass: 'tucan-confirm-panel',
      data: {
        title:        'Eliminar número',
        body:         `¿Está seguro de eliminar el número <strong>${n}</strong> de la lista?`,
        confirmLabel: 'Eliminar',
      },
    }).afterClosed().subscribe((confirmed) => {
      if (!confirmed || !this.raffle) { this.pendingRemove = null; return; }
      this.raffleSvc.removeBallNumber({
        number:     String(n),
        prizeId:    this.currentPrizeId,
        raffleUuid: this.raffle.uuid,
      }).subscribe({
        next: () => {
          this.drawnNumbers = this.drawnNumbers.filter(x => x !== n);
          this.pendingRemove = null;
        },
        error: () => { this.pendingRemove = null; },
      });
    });
  }

  openNumberPicker(): void {
    this.dialog.open(NumberPickerDialogComponent, {
      panelClass:   'number-picker-panel',
      disableClose: true,
      data: { drawnNumbers: [...this.drawnNumbers] },
    }).afterClosed().subscribe((num: number | null) => {
      if (num == null || !this.raffle) return;
      this.raffleSvc.enterBallNumber({
        number:     String(num),
        prizeId:    this.currentPrizeId,
        raffleUuid: this.raffle.uuid,
      }).subscribe({
        next: () => this.drawnNumbers = [...this.drawnNumbers, num],
      });
    });
  }

  goBack(): void {
    this.router.navigate(['/backoffice/consola']);
  }
}
