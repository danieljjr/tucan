import { Component, OnInit } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CommonModule } from '@angular/common';
import { BingoCardFormDialogComponent } from './bingo-card-form-dialog/bingo-card-form-dialog.component';
import { BingoCardService } from 'src/app/core/services/bingo-card.service';
import { BingoCard } from 'src/app/models/bingo-card.models';
import { ToastService } from 'src/app/core/services/toast.service';
import { TucanTableCardComponent } from 'src/app/shared/components/tucan-table-card/tucan-table-card.component';
import { TucanActionButtonsComponent } from 'src/app/shared/components/tucan-action-buttons/tucan-action-buttons.component';
import { TucanConfirmDialogComponent } from 'src/app/shared/components/tucan-confirm-dialog/tucan-confirm-dialog.component';

@Component({
  selector: 'app-bingo-cards',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatIconModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    TucanTableCardComponent,
    TucanActionButtonsComponent,
  ],
  templateUrl: './bingo-cards.page.html',
  styleUrls: ['./bingo-cards.page.scss'],
})
export class BingoCardsPage implements OnInit {
  displayedColumns: string[] = ['preview', 'status', 'actions'];
  cards: BingoCard[] = [];
  filteredCards: BingoCard[] = [];
  loading = false;
  error = '';
  zoomedCard: BingoCard | null = null;

  constructor(private dialog: MatDialog, private bingoCardService: BingoCardService, private toast: ToastService) {}

  ngOnInit(): void { this.loadCards(); }

  loadCards(): void {
    this.loading = true;
    this.error = '';
    this.bingoCardService.getBingoCards().subscribe({
      next: (cards) => {
        this.cards = cards;
        this.filteredCards = cards;
        this.loading = false;
      },
      error: () => {
        this.toast.error('Error al cargar los cartones.');
        this.loading = false;
      },
    });
  }

  filterCards(term: string): void {
    const t = term.toLowerCase();
    this.filteredCards = !term
      ? this.cards
      : this.cards.filter((c) =>
          [c.letterColor, c.cellColor, c.numberColor, c.status]
            .some((f) => f?.toLowerCase().includes(t))
        );
  }

  createCard(): void {
    const ref = this.dialog.open(BingoCardFormDialogComponent, {
      width: '680px',
      panelClass: 'tucan-admin-dialog',
      disableClose: true,
      data: null,
    });
    ref.afterClosed().subscribe((fd: FormData | undefined) => {
      if (!fd) return;
      this.bingoCardService.createBingoCard(fd).subscribe({
        next:  () => { this.toast.success('Cartón creado exitosamente.'); this.loadCards(); },
        error: () => this.toast.error('Error al crear el cartón.'),
      });
    });
  }

  updateCard(card: BingoCard): void {
    const ref = this.dialog.open(BingoCardFormDialogComponent, {
      width: '680px',
      panelClass: 'tucan-admin-dialog',
      disableClose: true,
      data: card,
    });
    ref.afterClosed().subscribe((fd: FormData | undefined) => {
      if (!fd) return;
      this.bingoCardService.updateBingoCard(fd).subscribe({
        next:  () => { this.toast.success('Cartón actualizado.'); this.loadCards(); },
        error: () => this.toast.error('Error al actualizar el cartón.'),
      });
    });
  }

  deleteCard(card: BingoCard): void {
    this.dialog.open(TucanConfirmDialogComponent, {
      panelClass: 'tucan-confirm-panel',
      data: { message: 'este cartón de bingo' },
    }).afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.bingoCardService.deleteBingoCard(card.uuid).subscribe({
        next:  () => { this.toast.success('Cartón eliminado.'); this.loadCards(); },
        error: () => this.toast.error('Error al eliminar el cartón.'),
      });
    });
  }
}
