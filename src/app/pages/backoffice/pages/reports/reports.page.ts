import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule, MatTabChangeEvent } from '@angular/material/tabs';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import {
  ArcElement, BarController, BarElement, CategoryScale, Chart, ChartConfiguration,
  DoughnutController, Filler, Legend, LinearScale, LineController, LineElement,
  PointElement, Tooltip,
} from 'chart.js';

import { UserService } from 'src/app/core/services/user.service';
import { ReportService, ReportEntry } from 'src/app/core/services/report.service';
import { AdminUser } from 'src/app/models/user.models';
import { TucanDatePipe } from 'src/app/shared/pipes/tucan-date.pipe';

Chart.register(
  LineController, LineElement, PointElement, LinearScale, CategoryScale,
  BarController, BarElement, ArcElement, DoughnutController, Tooltip, Legend, Filler,
);

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    MatTabsModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTableModule,
    MatProgressSpinnerModule,
    TucanDatePipe,
  ],
  templateUrl: './reports.page.html',
  styleUrls: ['./reports.page.scss'],
})
export class ReportsPage implements AfterViewInit, OnDestroy {

  // ── Chart refs (tab Gráfico) ──────────────────────────
  @ViewChild('lineChart')     lineChartRef!:     ElementRef<HTMLCanvasElement>;
  @ViewChild('barChart')      barChartRef!:      ElementRef<HTMLCanvasElement>;
  @ViewChild('doughnutChart') doughnutChartRef!: ElementRef<HTMLCanvasElement>;

  private lineChart?:     Chart<'line'>;
  private barChart?:      Chart<'bar'>;
  private doughnutChart?: Chart<'doughnut'>;
  private chartsInitialized = false;

  // ── Tab Lista: filtros ────────────────────────────────
  cashiers:            AdminUser[] = [];
  loadingCashiers    = false;
  selectedCashierUuid = '';
  startDate:           Date | null = null;
  endDate:             Date | null = null;

  // ── Tab Lista: resultados ─────────────────────────────
  reportEntries: ReportEntry[] = [];
  loadingReport  = false;
  reportError    = '';
  reportLoaded   = false;

  displayedColumns = ['raffle', 'customer', 'amount', 'comission', 'date'];

  stats = [
    { label: 'Total desembolsos', value: '₡0,00',  icon: 'payments'               },
    { label: 'Total créditos',    value: '000,000', icon: 'account_balance_wallet' },
    { label: 'Total usuarios',    value: '0',       icon: 'groups'                 },
    { label: 'Créditos activos',  value: '0',       icon: 'account_balance'        },
  ];

  constructor(
    private userService: UserService,
    private reportService: ReportService,
  ) {}

  ngAfterViewInit(): void {
    this.loadCashiers();
  }

  ngOnDestroy(): void {
    this.lineChart?.destroy();
    this.barChart?.destroy();
    this.doughnutChart?.destroy();
  }

  // ── Cajeros ───────────────────────────────────────────
  private loadCashiers(): void {
    this.loadingCashiers = true;
    this.userService.ensureRoles().subscribe({
      next: (roles) => {
        const cashierRole = roles.find(r => r.role?.toLowerCase() === 'cashier');
        if (!cashierRole) { this.loadingCashiers = false; return; }

        this.userService.getUsers(cashierRole.uuid).subscribe({
          next:  (users) => { this.cashiers = users; this.loadingCashiers = false; },
          error: ()      => { this.loadingCashiers = false; },
        });
      },
      error: () => { this.loadingCashiers = false; },
    });
  }

  // ── Validación del formulario ─────────────────────────
  get canSearch(): boolean {
    return !!this.startDate && !!this.endDate && !this.loadingReport;
  }

  // ── Obtener reporte ───────────────────────────────────
  getReport(): void {
    if (!this.canSearch) return;

    this.loadingReport = true;
    this.reportError   = '';
    this.reportLoaded  = false;

    const start = this.toApiDate(this.startDate!, false);
    const end   = this.toApiDate(this.endDate!,   true);

    this.reportService.getByUserAndDate(this.selectedCashierUuid, start, end).subscribe({
      next: (entries) => {
        this.reportEntries = entries;
        this.reportLoaded  = true;
        this.loadingReport = false;
      },
      error: () => {
        this.reportError   = 'Error al obtener el reporte. Intente nuevamente.';
        this.loadingReport = false;
      },
    });
  }

  get totalAmount(): number {
    return this.reportEntries.reduce((sum, e) => sum + Number(e.amount ?? 0), 0);
  }

  get totalComission(): number {
    return this.reportEntries.reduce((sum, e) => sum + Number(e.comission ?? 0), 0);
  }

  private toApiDate(date: Date, isEnd: boolean): string {
    const yyyy = date.getFullYear();
    const mm   = String(date.getMonth() + 1).padStart(2, '0');
    const dd   = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd} ${isEnd ? '23:59:59' : '00:00:00'}`;
  }

  // ── Cambio de tab → inicializar gráficos (lazy) ───────
  onTabChange(event: MatTabChangeEvent): void {
    if (event.index === 1 && !this.chartsInitialized) {
      this.chartsInitialized = true;
      setTimeout(() => this.initCharts(), 80);
    }
  }

  private initCharts(): void {
    if (this.lineChartRef?.nativeElement)     this.createLineChart();
    if (this.barChartRef?.nativeElement)      this.createBarChart();
    if (this.doughnutChartRef?.nativeElement) this.createDoughnutChart();
  }

  // ── Gráficos ──────────────────────────────────────────
  private createLineChart(): void {
    const config: ChartConfiguration<'line'> = {
      type: 'line',
      data: {
        labels: ['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'],
        datasets: [
          {
            label: 'Aprobadas',
            data: [0, 650, 380, 320, 2950, 1600, 620, 2880, 760, 1450, 980, 0],
            tension: 0.45,
            borderColor: '#0a681f',
            backgroundColor: 'rgba(10, 104, 31, 0.12)',
            pointBackgroundColor: '#0a681f',
            pointRadius: 4,
            fill: true,
          },
          {
            label: 'Rechazadas',
            data: [0, 820, 1700, 2500, 2720, 1300, 480, 0, 840, 120, 880, 0],
            tension: 0.45,
            borderColor: '#a32323',
            backgroundColor: 'rgba(163, 35, 35, 0.08)',
            pointBackgroundColor: '#a32323',
            pointRadius: 4,
            fill: true,
          },
        ],
      },
      options: this.getChartOptions(),
    };
    this.lineChart = new Chart(this.lineChartRef.nativeElement, config);
  }

  private createBarChart(): void {
    const config: ChartConfiguration<'bar'> = {
      type: 'bar',
      data: {
        labels: ['LU','MA','MI','JU','VI','SA','DO'],
        datasets: [
          { label: 'Solicitudes', data: [820, 640, 1150, 430, 630, 250, 1070], backgroundColor: '#f6c339', borderRadius: 12 },
          { label: 'Aceptadas',   data: [660, 540,  860, 410,  60, 180,  990], backgroundColor: '#0a681f', borderRadius: 12 },
        ],
      },
      options: this.getChartOptions(),
    };
    this.barChart = new Chart(this.barChartRef.nativeElement, config);
  }

  private createDoughnutChart(): void {
    const config: ChartConfiguration<'doughnut'> = {
      type: 'doughnut',
      data: {
        labels: ['Bingo', 'Sorteos', 'Usuarios', 'Banners', 'Otros'],
        datasets: [{
          data: [45, 25, 15, 10, 5],
          backgroundColor: ['#063d16','#0a681f','#f6c339','#ffe06b','#d6b04a'],
          borderWidth: 0,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: '#253128', font: { weight: 'bold' } },
          },
        },
      },
    };
    this.doughnutChart = new Chart(this.doughnutChartRef.nativeElement, config);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private getChartOptions(): any {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#253128', font: { weight: 'bold' } } },
      },
      scales: {
        x: { ticks: { color: '#66736a' }, grid: { color: 'rgba(6, 61, 22, 0.06)' } },
        y: { ticks: { color: '#66736a' }, grid: { color: 'rgba(6, 61, 22, 0.08)' } },
      },
    };
  }
}
