import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { BingoService, CustomerBingoCard } from 'src/app/core/services/bingo.service';
import { RaffleService } from 'src/app/core/services/raffle.service';
import { Raffle } from 'src/app/models/raffle.models';
import { AdminUser } from 'src/app/models/user.models';

interface RaffleSlide {
  uuid: string;
  name: string;
  imgUrl?: string;
  count: number;
}

@Component({
  selector: 'app-client-cartones',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './client-cartones.page.html',
  styleUrls: ['./client-cartones.page.scss'],
})
export class ClientCartonesPage implements OnInit {
  @ViewChild('sliderRef') sliderRef!: ElementRef<HTMLDivElement>;

  client: AdminUser | null = null;

  cards: CustomerBingoCard[] = [];
  raffleSlides: RaffleSlide[] = [];
  selectedRaffleUuid: string | null = null;

  loading = false;
  error   = '';

  zoomedCard: CustomerBingoCard | null = null;

  readonly BINGO_LETTERS = ['B', 'I', 'N', 'G', 'O'];

  // ── Drag to scroll ──────────────────────────────────────
  private isDragging  = false;
  private dragStartX  = 0;
  private scrollStart = 0;
  private dragMoved   = false;

  constructor(
    private bingoService: BingoService,
    private raffleService: RaffleService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.client = history.state?.client ?? null;
    if (!this.client) {
      this.router.navigate(['/backoffice/clientes']);
      return;
    }
    this.loadCards();
  }

  loadCards(): void {
    if (!this.client) return;
    this.loading = true;
    this.error   = '';

    forkJoin({
      cards:   this.bingoService.getCardsByCustomer(this.client.uuid),
      raffles: this.raffleService.getRaffles(),
    }).subscribe({
      next: ({ cards, raffles }) => {
        this.cards = cards;
        this.buildRaffleSlides(raffles);
        this.loading = false;
      },
      error: () => {
        this.error   = 'Error al cargar los cartones.';
        this.loading = false;
      },
    });
  }

  private buildRaffleSlides(raffles: Raffle[]): void {
    const imgMap  = new Map(raffles.map(r => [r.uuid, r.imgUrl]));
    const slideMap = new Map<string, RaffleSlide>();

    for (const card of this.cards) {
      if (!card.raffleUuid) continue;
      if (!slideMap.has(card.raffleUuid)) {
        slideMap.set(card.raffleUuid, {
          uuid:   card.raffleUuid,
          name:   card.raffleName ?? card.raffleUuid,
          imgUrl: imgMap.get(card.raffleUuid),
          count:  0,
        });
      }
      slideMap.get(card.raffleUuid)!.count++;
    }

    this.raffleSlides = Array.from(slideMap.values());

    // Seleccionar el primero automáticamente
    if (this.raffleSlides.length > 0) {
      this.selectedRaffleUuid = this.raffleSlides[0].uuid;
    }
  }

  get selectedCards(): CustomerBingoCard[] {
    if (!this.selectedRaffleUuid) return [];
    return this.cards.filter(c => c.raffleUuid === this.selectedRaffleUuid);
  }

  /** Convierte "14,27,31,51,70|5,21,43,47,68|..." en string[][] (filas × celdas) */
  parseRows(numbers: string | undefined): string[][] {
    if (!numbers) return Array.from({ length: 5 }, () => Array(5).fill(''));
    return numbers.split('|').map(row => row.split(','));
  }

  back(): void {
    this.router.navigate(['/backoffice/clientes']);
  }

  // ── Drag to scroll ──────────────────────────────────────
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

  onSlideClick(uuid: string): void {
    if (this.dragMoved) return;
    this.selectedRaffleUuid = uuid;
  }
}
