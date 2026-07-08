import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule, provideNativeDateAdapter } from '@angular/material/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CommonModule } from '@angular/common';
import { Banner, BannerDevice } from 'src/app/models/banner.models';
import { BannerService } from 'src/app/core/services/banner.service';
import { TucanModalComponent } from 'src/app/shared/components/tucan-modal/tucan-modal.component';

@Component({
  selector: 'app-banner-form-dialog',
  standalone: true,
  providers: [provideNativeDateAdapter()],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    TucanModalComponent,
  ],
  templateUrl: './banner-form-dialog.component.html',
  styleUrls: ['./banner-form-dialog.component.scss'],
})
export class BannerFormDialogComponent implements OnInit {
  isEditMode = !!this.data;
  selectedFile: File | null = null;
  previewUrl: string | null = null;
  showImgZoom = false;

  devices: BannerDevice[] = [];
  devicesLoading = false;

  bannerForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private dialogRef: MatDialogRef<BannerFormDialogComponent>,
    private bannerService: BannerService,
    @Inject(MAT_DIALOG_DATA) public data: Banner | null,
  ) {
    this.bannerForm = this.fb.group({
      title:       [this.data?.title       ?? '', []],
      subTitle:    [this.data?.subTitle    ?? '', []],
      description: [this.data?.description ?? '', []],
      btnText:     [this.data?.btnText     ?? '', []],
      btnUrl:      [this.data?.btnUrl      ?? '', []],
      deviceUuid:  [this.data?.deviceUuid  ?? '', [Validators.required]],
      expDate:     [this.data?.expDate ? this.parseDate(this.data.expDate) : null, [Validators.required]],
      seconds:     [this.data?.seconds     ?? 5, []],
    });
  }

  ngOnInit(): void {
    if (this.data?.imgUrl) {
      this.previewUrl = this.data.imgUrl;
    }
    this.loadDevices();
  }

  loadDevices(): void {
    this.devicesLoading = true;
    this.bannerService.getDevices().subscribe({
      next: (devices) => {
        this.devices = devices;
        this.devicesLoading = false;
        // Resolver deviceUuid: puede venir en deviceUuid, en device como UUID, o en device como nombre
        if (this.isEditMode && this.data) {
          let deviceUuid = this.data.deviceUuid ?? '';
          if (!deviceUuid && this.data.device) {
            const byUuid = devices.find((d) => d.uuid === this.data!.device);
            const byName = devices.find((d) => d.device.toLowerCase() === this.data!.device!.toLowerCase());
            deviceUuid = (byUuid ?? byName)?.uuid ?? '';
          }
          if (deviceUuid) this.bannerForm.get('deviceUuid')?.setValue(deviceUuid);
        }
      },
      error: () => {
        this.devicesLoading = false;
      },
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.selectedFile = file;

    const reader = new FileReader();
    reader.onload = () => (this.previewUrl = reader.result as string);
    reader.readAsDataURL(file);
  }

  removeImage(): void {
    this.selectedFile = null;
    this.previewUrl = null;
  }

  close(): void {
    this.dialogRef.close();
  }

  save(): void {
    if (this.bannerForm.invalid) {
      this.bannerForm.markAllAsTouched();
      return;
    }

    if (!this.isEditMode && !this.selectedFile) {
      return;
    }

    const v = this.bannerForm.value;
    const formData = new FormData();

    formData.append('title',       v.title       ?? '');
    formData.append('subTitle',    v.subTitle    ?? '');
    formData.append('description', v.description ?? '');
    formData.append('btnText',     v.btnText);
    formData.append('btnUrl',      v.btnUrl);
    formData.append('deviceUuid',  v.deviceUuid);
    formData.append('expDate',     this.formatDate(v.expDate));
    formData.append('seconds', String(Number(v.seconds ?? 5)));

    if (this.selectedFile) {
      formData.append('fileData', this.selectedFile, this.selectedFile.name);
    }

    if (this.isEditMode && this.data?.uuid) {
      formData.append('uuid', this.data.uuid);
    }

    this.dialogRef.close(formData);
  }

  hasError(controlName: string, errorName: string): boolean {
    const control = this.bannerForm.get(controlName);
    return !!(control && control.hasError(errorName) && (control.dirty || control.touched));
  }

  get imageRequired(): boolean {
    return !this.isEditMode && !this.selectedFile;
  }

  private parseDate(dateStr: string): Date {
    // Acepta "YYYY-MM-DD" o "YYYY-MM-DD HH:mm:ss"
    return new Date(dateStr.substring(0, 10).replace(/-/g, '/'));
  }

  private formatDate(date: Date | null): string {
    if (!date) return '';
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
