import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { Router, RouterModule } from '@angular/router';
import { TucanButtonComponent } from '../../shared/components/tucan-button/tucan-button.component';
import { addIcons } from 'ionicons';
import { timerOutline, cartOutline, syncOutline, peopleOutline, trophyOutline, trophy, leaf } from 'ionicons/icons';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { BreakpointObserver } from '@angular/cdk/layout';
import { Subscription, forkJoin, interval } from 'rxjs';
import { startWith, switchMap } from 'rxjs/operators';
import { LoginModalComponent } from '../../shared/components/login-modal/login-modal.component';
import { AuthService } from 'src/app/core/services/auth';
import { BannerService } from 'src/app/core/services/banner.service';
import { RaffleService } from 'src/app/core/services/raffle.service';
import { JackpotService } from 'src/app/core/services/jackpot.service';
import { Banner } from 'src/app/models/banner.models';
import { Raffle } from 'src/app/models/raffle.models';
import { FeatureItem } from 'src/app/models/featuredItem.models';
import { TucanDatePipe } from 'src/app/shared/pipes/tucan-date.pipe';
import { StepItem } from 'src/app/models/stepItem.models';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    IonicModule,
    RouterModule,
    MatDialogModule,
    TucanButtonComponent,
    TucanDatePipe,
  ],
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
})

export class HomePage implements OnInit, OnDestroy {

  // ── Banners ─────────────────────────────────────────
  allBanners:  Banner[] = [];
  isDesktop    = false;
  private bpSub?: Subscription;
  private jackpotSub?: Subscription;
  jackpotAmount = 125875.50;

  get heroSlides(): Banner[] {
    const device = this.isDesktop ? 'desktop' : 'mobile';
    return this.allBanners.filter(b => b.device?.toLowerCase() === device);
  }
  // ────────────────────────────────────────────────────

  constructor(
    private dialog:      MatDialog,
    private authSvc:     AuthService,
    private bannerSvc:   BannerService,
    private raffleSvc:   RaffleService,
    private jackpotSvc:  JackpotService,
    private bp:          BreakpointObserver,
    private router:      Router,
  ) {
    addIcons({ timerOutline, cartOutline, syncOutline, peopleOutline, trophyOutline, trophy, leaf });
  }

  features: FeatureItem[] = [
    { icon: 'assets/images/jackpots.png', title: 'Jackpots', subtitle: 'Progresivos' },
    { icon: 'assets/images/payments.png', title: 'Pagos', subtitle: 'Rápidos' },
    { icon: 'assets/images/security.png', title: 'Juega seguro', subtitle: 'Y responsable' },
    { icon: 'assets/images/support.png', title: 'Soporte 24/7', subtitle: 'En tu idioma' },
  ];

  raffles: Raffle[] = [];
  upcomingRaffles: Raffle[] = [];
  allRaffles: Raffle[] = [];
  private liveStatusUuid: string | null = null;
  private activeStatusUuid: string | null = null;

  steps: StepItem[] = [
    {
      icon: 'assets/images/register.svg',
      title: 'Regístrate',
      subtitle: 'Es rápido y gratis',
    },
    {
      icon: 'assets/images/deposit.svg',
      title: 'Deposita',
      subtitle: 'Múltiples métodos',
    },
    {
      icon: 'assets/images/play.svg',
      title: 'Juega',
      subtitle: 'Y gana premios',
    },
    {
      icon: 'assets/images/withdraw.svg',
      title: 'Retira',
      subtitle: 'Tus ganancias',
    },
  ];
  countdownDisplay = '00:00:00';
  private heroTimeout?: ReturnType<typeof setTimeout>;
  private countdownInterval?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    // Detectar breakpoint y reaccionar a cambios
    this.bpSub = this.bp.observe('(min-width: 768px)').subscribe(({ matches }) => {
      this.isDesktop = matches;
      this.activeHeroIndex = 0;
      this.restartHeroAutoplay();
    });

    // Banners + devices
    forkJoin({
      banners: this.bannerSvc.getBanners(),
      devices: this.bannerSvc.getDevices(),
    }).subscribe({
      next: ({ banners, devices }) => {
        const deviceMap = new Map(devices.map(d => [d.uuid, d.device.toLowerCase()]));
        this.allBanners = banners.map(b => ({
          ...b,
          device: deviceMap.get(b.device ?? '') ?? b.device,
        }));
        this.activeHeroIndex = 0;
        this.restartHeroAutoplay();
      },
      error: (err) => console.warn('[Home] Error cargando banners:', err),
    });

    // Statuses — necesario para detectar cuál raffle está en vivo
    this.raffleSvc.ensureStatuses().subscribe({
      next: (statuses) => {
        this.liveStatusUuid   = statuses.find(s => s.status.toLowerCase().includes('vivo'))?.uuid ?? null;
        this.activeStatusUuid = statuses.find(s => s.status.toLowerCase() === 'activo')?.uuid ?? null;
        this.startCountdown();
      },
    });

    // Juegos del home (grid de cards)
    this.raffleSvc.getRafflesByType().subscribe({
      next:  (raffles) => this.raffles = raffles,
      error: (err)     => console.warn('[Home] Error cargando juegos:', err),
    });

    // Próximos bingos (sidebar jackpot list)
    this.raffleSvc.getRafflesByTime().subscribe({
      next:  (raffles) => this.upcomingRaffles = raffles,
      error: (err)     => console.warn('[Home] Error cargando próximos bingos:', err),
    });

    // Todos los raffles — para el panel de próximo/en vivo
    this.raffleSvc.getRaffles().subscribe({
      next: (raffles) => {
        this.allRaffles = raffles;
        this.startCountdown();
      },
      error: (err) => console.warn('[Home] Error cargando todos los raffles:', err),
    });

    // Jackpot — polling cada 5 segundos
    this.jackpotSub = interval(5000).pipe(
      startWith(0),
      switchMap(() => this.jackpotSvc.getJackpot()),
    ).subscribe(amount => this.jackpotAmount = amount);
  }

  ngOnDestroy(): void {
    this.stopHeroAutoplay();
    this.stopCountdown();
    this.bpSub?.unsubscribe();
    this.jackpotSub?.unsubscribe();
  }

  startHeroAutoplay(): void {
    const banner = this.heroSlides[this.activeHeroIndex];
    const ms = (banner?.seconds ?? 3) * 1000;
    this.heroTimeout = setTimeout(() => this.nextHero(), ms);
  }

  stopHeroAutoplay(): void {
    if (this.heroTimeout) {
      clearTimeout(this.heroTimeout);
      this.heroTimeout = undefined;
    }
  }

  activeHeroIndex = 0;

  restartHeroAutoplay(): void {
    this.stopHeroAutoplay();
    this.startHeroAutoplay();
  }
  nextHero(): void {
    this.activeHeroIndex =
      (this.activeHeroIndex + 1) % this.heroSlides.length;

    this.restartHeroAutoplay();
  }

  prevHero(): void {
    this.activeHeroIndex =
      this.activeHeroIndex === 0
        ? this.heroSlides.length - 1
        : this.activeHeroIndex - 1;

    this.restartHeroAutoplay();
  }

  goToHero(index: number): void {
    this.activeHeroIndex = index;

    this.restartHeroAutoplay();
  }
  get nextRaffle(): Raffle | null {
    if (!this.allRaffles.length) return null;

    // Prioridad 1: el que esté en vivo
    if (this.liveStatusUuid) {
      const live = this.allRaffles.find(r => r.status === this.liveStatusUuid);
      if (live) return live;
    }

    // Prioridad 2: el activo más próximo por fecha
    const candidates = this.allRaffles
      .filter(r => this.activeStatusUuid ? r.status === this.activeStatusUuid : true)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return candidates[0] ?? null;
  }

  isRaffleLive(raffle: Raffle): boolean {
    if (!this.liveStatusUuid) return false;
    return raffle.status === this.liveStatusUuid;
  }

  get isNextLive(): boolean {
    if (!this.liveStatusUuid || !this.nextRaffle) return false;
    return this.nextRaffle.status === this.liveStatusUuid;
  }

  get nextRafflePrize(): string | null {
    const p = this.nextRaffle?.prize?.find(p => p.order === 1);
    return p?.prize ?? null;
  }

  get nextRaffleBuyPrice(): number {
    if (!this.nextRaffle) return 0;
    return this.isNextLive
      ? (this.nextRaffle.changeAmount ?? this.nextRaffle.cost)
      : this.nextRaffle.cost;
  }

  private startCountdown(): void {
    this.stopCountdown();
    this.updateCountdown();
    this.countdownInterval = setInterval(() => this.updateCountdown(), 1000);
  }

  private stopCountdown(): void {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = undefined;
    }
  }

  private updateCountdown(): void {
    const raffle = this.nextRaffle;
    if (!raffle?.date) { this.countdownDisplay = '00:00:00'; return; }
    const diff = new Date(raffle.date).getTime() - Date.now();
    if (diff <= 0) { this.countdownDisplay = '00:00:00'; return; }
    const h = Math.floor(diff / 3_600_000);
    const m = Math.floor((diff % 3_600_000) / 60_000);
    const s = Math.floor((diff % 60_000) / 1_000);
    this.countdownDisplay = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  playGame(raffle: Raffle): void {
    if (!this.authSvc.isAuthenticated()) {
      this.openLoginModal();
      return;
    }
    this.router.navigate(['/bingo-game'], { state: { raffle } });
  }

  openLoginModal(): void {
    this.dialog.open(LoginModalComponent, {
      panelClass: 'tucan-login-dialog',
      backdropClass: 'tucan-dialog-backdrop',
      autoFocus: false,
      disableClose: true,
    });
  }
}