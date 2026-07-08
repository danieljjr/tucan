import { Component, OnInit } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CommonModule } from '@angular/common';
import { BannerFormDialogComponent } from './banner-form-dialog/banner-form-dialog.component';
import { BannerService } from 'src/app/core/services/banner.service';
import { Banner, BannerDevice } from 'src/app/models/banner.models';
import { ToastService } from 'src/app/core/services/toast.service';
import { TucanDatePipe } from 'src/app/shared/pipes/tucan-date.pipe';
import { TucanTableCardComponent } from 'src/app/shared/components/tucan-table-card/tucan-table-card.component';
import { TucanActionButtonsComponent } from 'src/app/shared/components/tucan-action-buttons/tucan-action-buttons.component';
import { TucanConfirmDialogComponent } from 'src/app/shared/components/tucan-confirm-dialog/tucan-confirm-dialog.component';

@Component({
  selector: 'app-banners',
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
  templateUrl: './banners.page.html',
  styleUrls: ['./banners.page.scss'],
})
export class BannersPage implements OnInit {
  displayedColumns: string[] = ['image', 'btnText', 'btnUrl', 'device', 'title', 'actions'];
  banners: Banner[] = [];
  filteredBanners: Banner[] = [];
  devices: BannerDevice[] = [];
  loading = false;
  error = '';

  constructor(private dialog: MatDialog, private bannerService: BannerService, private toast: ToastService) {}

  ngOnInit(): void {
    this.loadDevices();
    this.loadBanners();
  }

  loadDevices(): void {
    this.bannerService.getDevices().subscribe({
      next: (devices) => (this.devices = devices),
    });
  }

  loadBanners(): void {
    this.loading = true;
    this.error = '';
    this.bannerService.getBanners().subscribe({
      next: (banners) => {
        this.banners = banners;
        this.filteredBanners = banners;
        this.loading = false;
      },
      error: () => {
        this.toast.error('Error al cargar los banners.');
        this.loading = false;
      },
    });
  }

  /** Resuelve el nombre del device: por deviceUuid → por device como UUID → por device como nombre */
  resolveDevice(banner: Banner): string {
    if (banner.deviceUuid) {
      const found = this.devices.find((d) => d.uuid === banner.deviceUuid);
      if (found) return found.device;
    }
    if (banner.device) {
      const byUuid = this.devices.find((d) => d.uuid === banner.device);
      if (byUuid) return byUuid.device;
      return banner.device;
    }
    return '—';
  }

  filterBanners(term: string): void {
    const t = term.toLowerCase();
    this.filteredBanners = !term
      ? this.banners
      : this.banners.filter((b) =>
          [b.btnText, b.btnUrl, b.title, this.resolveDevice(b)]
            .some((f) => f?.toLowerCase().includes(t))
        );
  }

  createBanner(): void {
    const dialogRef = this.dialog.open(BannerFormDialogComponent, {
      width: '520px',
      panelClass: 'tucan-admin-dialog',
      disableClose: true,
      data: null,
    });

    dialogRef.afterClosed().subscribe((formData: FormData | undefined) => {
      if (!formData) return;
      this.bannerService.createBanner(formData).subscribe({
        next:  () => { this.toast.success('Banner creado exitosamente.'); this.loadBanners(); },
        error: () => this.toast.error('Error al crear el banner.'),
      });
    });
  }

  updateBanner(banner: Banner): void {
    const dialogRef = this.dialog.open(BannerFormDialogComponent, {
      width: '520px',
      panelClass: 'tucan-admin-dialog',
      disableClose: true,
      data: banner,
    });

    dialogRef.afterClosed().subscribe((formData: FormData | undefined) => {
      if (!formData) return;
      this.bannerService.updateBanner(formData).subscribe({
        next:  () => { this.toast.success('Banner actualizado.'); this.loadBanners(); },
        error: () => this.toast.error('Error al actualizar el banner.'),
      });
    });
  }

  deleteBanner(banner: Banner): void {
    this.dialog.open(TucanConfirmDialogComponent, {
      panelClass: 'tucan-confirm-panel',
      data: { message: `el banner "${banner.title || banner.btnText}"` },
    }).afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.bannerService.deleteBanner(banner.uuid).subscribe({
        next:  () => { this.toast.success('Banner eliminado.'); this.loadBanners(); },
        error: () => this.toast.error('Error al eliminar el banner.'),
      });
    });
  }
}
