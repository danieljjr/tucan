import { Component, OnInit } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { TucanTableCardComponent } from 'src/app/shared/components/tucan-table-card/tucan-table-card.component';
import { TucanActionButtonsComponent } from 'src/app/shared/components/tucan-action-buttons/tucan-action-buttons.component';
import { TucanConfirmDialogComponent } from 'src/app/shared/components/tucan-confirm-dialog/tucan-confirm-dialog.component';
import { RaffleService } from 'src/app/core/services/raffle.service';
import { Raffle, RaffleStatus } from 'src/app/models/raffle.models';
import { TucanDatePipe } from 'src/app/shared/pipes/tucan-date.pipe';
import { ToastService } from 'src/app/core/services/toast.service';

@Component({
  selector: 'app-raffles',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatIconModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    TucanTableCardComponent,
    TucanActionButtonsComponent,
    TucanDatePipe,
  ],

  templateUrl: './raffles.page.html',
  styleUrls: ['./raffles.page.scss'],
})
export class RafflesPage implements OnInit {
  displayedColumns: string[] = ['image', 'name', 'cost', 'qty', 'date', 'status', 'actions'];
  raffles: Raffle[] = [];
  filteredRaffles: Raffle[] = [];
  loading = false;
  error = '';
  statuses: RaffleStatus[] = [];
  zoomedImgUrl: string | null = null;

  constructor(
    private dialog: MatDialog,
    private raffleService: RaffleService,
    private router: Router,
    private toast: ToastService,
  ) {}

  ngOnInit(): void {
    this.raffleService.ensureStatuses().subscribe({
      next: (statuses) => (this.statuses = statuses),
      error: () => {},
    });
    this.loadRaffles();
  }

  loadRaffles(): void {
    this.loading = true;
    this.error = '';
    this.raffleService.getRaffles().subscribe({
      next: (raffles) => {
        this.raffles = raffles;
        this.filteredRaffles = raffles;
        this.loading = false;
      },
      error: () => {
        this.toast.error('Error al cargar los sorteos.');
        this.loading = false;
      },
    });
  }

  createRaffle(): void {
    this.router.navigate(['/backoffice/sorteo-form']);
  }

  updateRaffle(raffle: Raffle): void {
    this.router.navigate(['/backoffice/sorteo-form'], { state: { raffle } });
  }

  filterRaffles(term: string): void {
    this.filteredRaffles = !term
      ? this.raffles
      : this.raffles.filter((r) =>
          [r.name].some((f) => f?.toLowerCase().includes(term))
        );
  }

  deleteRaffle(raffle: Raffle): void {
    this.dialog.open(TucanConfirmDialogComponent, {
      panelClass: 'tucan-confirm-panel',
      data: { message: `el sorteo "${raffle.name}"` },
    }).afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.raffleService.deleteRaffle(raffle.uuid).subscribe({
        next:  () => { this.toast.success('Sorteo eliminado.'); this.loadRaffles(); },
        error: () => this.toast.error('Error al eliminar el sorteo.'),
      });
    });
  }

  resolveStatus(raffle: Raffle): string {
    if (raffle.statusUuid) {
      const found = this.statuses.find((s) => s.uuid === raffle.statusUuid);
      if (found) return found.status;
    }
    if (raffle.status) {
      const found = this.statuses.find((s) => s.uuid === raffle.status);
      if (found) return found.status;
      return raffle.status;
    }
    return '—';
  }

  statusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'active':
      case 'activo':        return '';
      case 'en vivo':
      case 'live':          return 'live';
      case 'waiting':
      case 'en espera':     return 'waiting';
      case 'disabled':
      case 'deshabilitado': return 'disabled';
      case 'deleted':
      case 'eliminado':     return 'deleted';
      default:              return 'inactive';
    }
  }

}
