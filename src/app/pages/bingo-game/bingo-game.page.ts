import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Subscription } from 'rxjs';

import { BingoService, CustomerBingoCard } from 'src/app/core/services/bingo.service';
import { AuthService } from 'src/app/core/services/auth';
import { BallDrawService } from 'src/app/core/services/ball-draw.service';
import { Raffle } from 'src/app/models/raffle.models';

interface RaffleGroup {
  raffleUuid:  string;
  raffleName:  string;
  cards:       CustomerBingoCard[];
}

@Component({
  selector: 'app-bingo-game',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './bingo-game.page.html',
  styleUrls: ['./bingo-game.page.scss'],
})
export class BingoGamePage implements OnInit, OnDestroy {

  raffle: Raffle | null = null;

  loading  = true;
  error    = '';

  allCards:      CustomerBingoCard[] = [];
  raffleGroups:  RaffleGroup[]       = [];
  activeGroup:   RaffleGroup | null  = null;

  zoomedCard:   CustomerBingoCard | null = null;
  zoomedSample: typeof this.SAMPLE_CARDS[0] | null = null;
  singleCol = false;

  // TODO: quitar — números hardcoded para probar las bolitas
  calledNumbers: number[] = [3, 22, 40, 55, 68];
  bingoWon = false;
  private drawSub: Subscription | null = null;

  /** ids de cartones volteados (flip) */
  private flipped = new Set<number>();

  @ViewChild('ballsScroll') ballsScrollRef!: ElementRef<HTMLDivElement>;

  readonly BINGO_LETTERS = ['B', 'I', 'N', 'G', 'O'];
  readonly STREAMING_GIF = 'assets/images/registered.gif';
  readonly CELL_INDEXES  = [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24];

  /** Cartones hardcodeados — placeholder hasta que lleguen del API */
  readonly SAMPLE_CARDS = [
    {
      id: 1,
      cellColor:   '#1c8c31',
      letterColor: '#f6c339',
      numberColor: '#063d16',
      bgImgUrl:    'assets/images/bingo-tucan.png',
      numbers: [
        [3,  18, 35, 52, 68],
        [7,  22, 40, 55, 74],
        [12, 27, 0,  59, 70],  // 0 = FREE
        [1,  25, 44, 53, 66],
        [9,  16, 38, 50, 72],
      ],
    },
    {
      id: 2,
      cellColor:   '#c8951a',
      letterColor: '#063d16',
      numberColor: '#063d16',
      bgImgUrl:    'assets/images/bingo-oro.png',
      numbers: [
        [5,  20, 33, 51, 65],
        [2,  19, 41, 58, 71],
        [14, 24, 0,  60, 69],
        [8,  30, 36, 54, 73],
        [11, 17, 43, 57, 64],
      ],
    },
    {
      id: 3,
      cellColor:   '#1a5ca8',
      letterColor: '#f6c339',
      numberColor: '#0d2d54',
      bgImgUrl:    'assets/images/bingo-millonario.png',
      numbers: [
        [4,  21, 34, 56, 67],
        [6,  29, 42, 50, 75],
        [13, 23, 0,  61, 70],
        [10, 28, 37, 53, 63],
        [15, 26, 39, 48, 72],
      ],
    },
    {
      id: 4,
      cellColor:   '#8B1a1a',
      letterColor: '#f6c339',
      numberColor: '#3d0606',
      bgImgUrl:    'assets/images/bingo-latino.png',
      numbers: [
        [2,  17, 32, 49, 64],
        [9,  20, 45, 52, 69],
        [11, 26, 0,  58, 73],
        [5,  22, 38, 56, 71],
        [14, 30, 43, 51, 68],
      ],
    },
  ];

  constructor(
    private bingoService: BingoService,
    private authService:  AuthService,
    private ballDrawSvc:  BallDrawService,
    private router:       Router,
  ) {
    this.raffle = this.router.getCurrentNavigation()?.extras?.state?.['raffle'] ?? null;
  }

  ngOnInit(): void {
    this.drawSub = this.ballDrawSvc.drawnNumber$.subscribe(({ raffleUuid, number }) => {
      // Ignorar números de otros sorteos (si el payload trae raffleUuid)
      if (raffleUuid && this.raffle?.uuid && raffleUuid !== this.raffle.uuid) return;
      if (this.calledNumbers.includes(number)) return;

      this.calledNumbers = [...this.calledNumbers, number];
      this.checkBingo();
      setTimeout(() => {
        const el = this.ballsScrollRef?.nativeElement;
        if (el) el.scrollLeft = el.scrollWidth;
      });
    });
    this.ballDrawSvc.startListening();

    const user = this.authService.getUser();
    if (!user?.uuid) {
      this.router.navigate(['/']);
      return;
    }

    this.bingoService.getCardsByCustomer(user.uuid).subscribe({
      next: (cards) => {
        this.allCards    = cards;
        this.raffleGroups = this.buildGroups(cards);
        this.activeGroup  = this.raffleGroups[0] ?? null;
        this.loading      = false;
      },
      error: () => {
        this.error   = 'No se pudieron cargar tus cartones.';
        this.loading = false;
      },
    });
  }

  private buildGroups(cards: CustomerBingoCard[]): RaffleGroup[] {
    const map = new Map<string, RaffleGroup>();
    for (const card of cards) {
      const key  = card.raffleUuid ?? 'sin-sorteo';
      const name = card.raffleName ?? 'Sorteo';
      if (!map.has(key)) map.set(key, { raffleUuid: key, raffleName: name, cards: [] });
      map.get(key)!.cards.push(card);
    }
    return Array.from(map.values());
  }

  selectGroup(group: RaffleGroup): void {
    this.activeGroup = group;
  }

  openZoom(card: CustomerBingoCard): void {
    this.zoomedCard = card;
  }

  closeZoom(): void {
    this.zoomedCard = null;
  }

  isNumberCalled(n: number): boolean {
    return n !== 0 && this.calledNumbers.includes(n);
  }

  toggleFlip(cardId: number): void {
    if (this.flipped.has(cardId)) this.flipped.delete(cardId);
    else this.flipped.add(cardId);
  }

  isFlipped(cardId: number): boolean {
    return this.flipped.has(cardId);
  }

  private checkBingo(): void {
    if (this.bingoWon) return;
    this.bingoWon = this.SAMPLE_CARDS.some(card =>
      card.numbers.every(row =>
        row.every(cell => cell === 0 || this.calledNumbers.includes(cell))
      )
    );
  }

  ngOnDestroy(): void {
    this.drawSub?.unsubscribe();
    this.ballDrawSvc.stopListening();
  }

  toggleLayout(): void { this.singleCol = !this.singleCol; }

  goBack(): void {
    this.router.navigate(['/']);
  }

  /** Convierte "r1n1,r1n2,...|r2n1,..." → string[][] */
  parseRows(numbers: string | undefined): string[][] {
    if (!numbers) return Array.from({ length: 5 }, () => Array(5).fill(''));
    return numbers.split('|').map(row => row.split(','));
  }
}
