import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CommonModule } from '@angular/common';
import { forkJoin } from 'rxjs';
import { UserService } from 'src/app/core/services/user.service';
import { AdminUser, CreateUserRequest, Role, UpdateUserRequest, UserStatus } from 'src/app/models/user.models';
import { TucanModalComponent } from 'src/app/shared/components/tucan-modal/tucan-modal.component';

export interface ClientDialogData {
  /** Cliente a editar; null = creación */
  client: AdminUser | null;
  /** Fija el rol en "customer" (deshabilitado). Lo usa el cajero al crear. */
  lockRoleToCustomer?: boolean;
}

@Component({
  selector: 'app-client-form-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    TucanModalComponent,
  ],
  templateUrl: './client-form-dialog.component.html',
  styleUrls: ['./client-form-dialog.component.scss'],
})
export class ClientFormDialogComponent implements OnInit {
  private client = this.data?.client ?? null;
  isEditMode = !!this.client;
  roles: Role[] = [];
  statuses: UserStatus[] = [];
  loadingCatalogs = true;

  clientForm = this.fb.group({
    name:       [this.client?.name ?? '',      [Validators.required]],
    userName:   [this.client?.userName ?? '',  [Validators.required]],
    password:   ['',                           this.client ? [] : [Validators.required]],
    email:      [this.client?.email ?? '',     [Validators.required, Validators.email]],
    telephone:  [this.client?.telephone ?? '', [Validators.required, Validators.pattern(/^[0-9]{8}$/)]],
    roleUuid:   [this.client?.roleUuid ?? '',  [Validators.required]],
    statusUuid: [this.client?.statusUuid ?? '', [Validators.required]],
    coins:      [this.client?.coins ?? 0,      [Validators.required]],
  });

  constructor(
    private fb: FormBuilder,
    private dialogRef: MatDialogRef<ClientFormDialogComponent>,
    private userService: UserService,
    @Inject(MAT_DIALOG_DATA) public data: ClientDialogData | null,
  ) {}

  ngOnInit(): void {
    forkJoin({
      roles:    this.userService.ensureRoles(),
      statuses: this.userService.ensureStatuses(),
    }).subscribe({
      next: ({ roles, statuses }) => {
        this.roles    = roles;
        this.statuses = statuses;
        this.loadingCatalogs = false;

        if (this.isEditMode && this.client) {
          const client = this.client;
          let roleUuid = client.roleUuid ?? '';
          if (!roleUuid && client.role) {
            const byUuid = roles.find((r) => r.uuid === client.role);
            const byName = roles.find((r) => r.role?.toLowerCase() === client.role?.toLowerCase());
            roleUuid = (byUuid ?? byName)?.uuid ?? '';
          }

          let statusUuid = client.statusUuid ?? '';
          if (!statusUuid && client.status) {
            const byUuid = statuses.find((s) => s.uuid === client.status);
            const byName = statuses.find((s) => s.status?.toLowerCase() === client.status?.toLowerCase());
            statusUuid = (byUuid ?? byName)?.uuid ?? '';
          }

          this.clientForm.patchValue({ roleUuid, statusUuid });
        }

        // Cajero creando: rol fijo en "customer" y deshabilitado
        if (!this.isEditMode && this.data?.lockRoleToCustomer) {
          const customer = roles.find((r) => r.role?.toLowerCase() === 'customer');
          if (customer) {
            this.clientForm.get('roleUuid')?.setValue(customer.uuid);
            this.clientForm.get('roleUuid')?.disable();
          }
        }
      },
      error: () => (this.loadingCatalogs = false),
    });
  }

  close(): void {
    this.dialogRef.close();
  }

  save(): void {
    if (this.clientForm.invalid) {
      this.clientForm.markAllAsTouched();
      return;
    }

    // getRawValue incluye controles deshabilitados (rol fijado a customer)
    const v = this.clientForm.getRawValue();

    if (this.isEditMode) {
      const body: UpdateUserRequest = {
        uuid:       this.client!.uuid,
        name:       v.name!,
        userName:   v.userName!,
        password:   v.password ?? '',
        email:      v.email!,
        telephone:  v.telephone!,
        roleUuid:   v.roleUuid!,
        statusUuid: v.statusUuid!,
        coins:      Number(v.coins),
      };
      this.dialogRef.close(body);
    } else {
      const body: CreateUserRequest = {
        name:       v.name!,
        userName:   v.userName!,
        password:   v.password!,
        email:      v.email!,
        telephone:  v.telephone!,
        roleUuid:   v.roleUuid!,
        statusUuid: v.statusUuid!,
        coins:      Number(v.coins),
      };
      this.dialogRef.close(body);
    }
  }

  onlyNumbers(event: Event, controlName: string): void {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/[^0-9]/g, '');
    this.clientForm.get(controlName)?.setValue(input.value, { emitEvent: false });
  }

  hasError(controlName: string, errorName: string): boolean {
    const control = this.clientForm.get(controlName);
    return !!(control && control.hasError(errorName) && (control.dirty || control.touched));
  }
}
