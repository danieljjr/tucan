import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { RaffleService } from 'src/app/core/services/raffle.service';
import { ApiPrizeEntry, Raffle, RaffleStatus, WinningType } from 'src/app/models/raffle.models';
import { TucanConfirmDialogComponent } from 'src/app/shared/components/tucan-confirm-dialog/tucan-confirm-dialog.component';
import { TucanDatePipe } from 'src/app/shared/pipes/tucan-date.pipe';

@Component({
  selector: 'app-consola',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatProgressSpinnerModule, TucanDatePipe],
  templateUrl: './consola.page.html',
  styleUrls: ['./consola.page.scss'],
})
export class ConsolaPage implements OnInit {
  raffles: Raffle[] = [];
  selected: Raffle | null = null;
  loading = true;
  error = false;
  private statuses: RaffleStatus[] = [];
  private winningTypes: WinningType[] = [];

  starting = false;

  constructor(
    private raffleSvc: RaffleService,
    private dialog:    MatDialog,
    private router:    Router,
  ) {}

  ngOnInit(): void {
    this.raffleSvc.ensureStatuses().subscribe({ next: (s) => (this.statuses = s) });
    this.raffleSvc.ensureWinningTypes().subscribe({ next: (wt) => (this.winningTypes = wt) });
    this.raffleSvc.getRaffles().subscribe({
      next:  (r) => { this.raffles = r; this.loading = false; },
      error: ()  => { this.error = true; this.loading = false; },
    });
  }

  /** Premios ordenados por order (1 = premio mayor, el último es el próximo a sortear) */
  sortedPrizes(raffle: Raffle): ApiPrizeEntry[] {
    return [...(raffle.prize ?? [])].sort((a, b) => a.order - b.order);
  }

  winningTypeName(uuid: string): string {
    return this.winningTypes.find(w => w.uuid === uuid)?.winningtype ?? '—';
  }

  resolveStatus(raffle: Raffle): string {
    const uuid = raffle.statusUuid ?? raffle.status;
    if (uuid) {
      const found = this.statuses.find((s) => s.uuid === uuid);
      if (found) return found.status;
    }
    return raffle.status ?? '';
  }

  /** order del premio elegido para sortear; null = el último por defecto */
  selectedPrizeOrder: number | null = null;

  select(raffle: Raffle): void {
    this.selected = this.selected?.uuid === raffle.uuid ? null : raffle;
    this.selectedPrizeOrder = null;
  }

  selectPrize(p: ApiPrizeEntry): void {
    this.selectedPrizeOrder = p.order;
  }

  isNextPrize(p: ApiPrizeEntry): boolean {
    if (this.selectedPrizeOrder != null) return p.order === this.selectedPrizeOrder;
    if (!this.selected) return false;
    const prizes = this.sortedPrizes(this.selected);
    return p.order === prizes[prizes.length - 1]?.order;
  }

  /** Premio que se jugará al iniciar: el elegido, o el último por defecto */
  private nextPrize(raffle: Raffle): ApiPrizeEntry | undefined {
    const prizes = this.sortedPrizes(raffle);
    if (this.selectedPrizeOrder != null) {
      return prizes.find(p => p.order === this.selectedPrizeOrder) ?? prizes[prizes.length - 1];
    }
    return prizes[prizes.length - 1];
  }

  startRaffle(): void {
    if (!this.selected) return;
    const raffle = this.selected;
    this.dialog.open(TucanConfirmDialogComponent, {
      panelClass: 'tucan-confirm-panel',
      data: {
        title:        'Iniciar sorteo',
        body:         `¿Está seguro de iniciar <strong>${raffle.name}</strong>? Esto hará que el sorteo esté en vivo.`,
        confirmLabel: 'Iniciar',
      },
    }).afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      const liveStatus = this.statuses.find(s => s.status.toLowerCase().includes('vivo'))?.uuid;
      if (!liveStatus) return;

      const prize = this.nextPrize(raffle);

      this.starting = true;
      this.raffleSvc.updateState({
        status:          liveStatus,
        raffleUuid:      raffle.uuid,
        winningTypeUuid: prize?.type,
      }).subscribe({
        next: () => {
          this.starting = false;
          this.router.navigate(['/backoffice/game-console', raffle.uuid], { state: { prize } });
        },
        error: () => { this.starting = false; },
      });
    });
  }

  statusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'active':
      case 'activo':        return 'active';
      case 'waiting':
      case 'en espera':     return 'waiting';
      case 'en vivo':
      case 'live':          return 'live';
      case 'disabled':
      case 'deshabilitado': return 'disabled';
      case 'deleted':
      case 'eliminado':     return 'deleted';
      default:              return 'inactive';
    }
  }
}
