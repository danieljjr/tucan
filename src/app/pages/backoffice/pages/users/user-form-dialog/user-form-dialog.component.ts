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

@Component({
  selector: 'app-user-form-dialog',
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
  templateUrl: './user-form-dialog.component.html',
  styleUrls: ['./user-form-dialog.component.scss'],
})
export class UserFormDialogComponent implements OnInit {
  isEditMode = !!this.data;
  roles: Role[] = [];
  statuses: UserStatus[] = [];
  loadingCatalogs = true;

  userForm = this.fb.group({
    name:      [this.data?.name ?? '',      [Validators.required]],
    userName:  [this.data?.userName ?? '',  [Validators.required]],
    password:  ['',                         this.data ? [] : [Validators.required]],
    email:     [this.data?.email ?? '',     [Validators.required, Validators.email]],
    telephone: [this.data?.telephone ?? '', [Validators.required, Validators.pattern(/^[0-9]{8}$/)]],
    roleUuid:  [this.data?.roleUuid ?? '',  [Validators.required]],
    statusUuid:[this.data?.statusUuid ?? '',[Validators.required]],
    coins:     [this.data?.coins ?? 0,      [Validators.required]],
  });

  constructor(
    private fb: FormBuilder,
    private dialogRef: MatDialogRef<UserFormDialogComponent>,
    private userService: UserService,
    @Inject(MAT_DIALOG_DATA) public data: AdminUser | null
  ) {}

  ngOnInit(): void {
    forkJoin({
      roles:    this.userService.getRoles(),
      statuses: this.userService.getUserStatuses(),
    }).subscribe({
      next: ({ roles, statuses }) => {
        this.roles    = roles;
        this.statuses = statuses;
        this.loadingCatalogs = false;

        if (this.isEditMode && this.data) {
          // Resolver roleUuid: puede venir en roleUuid, en role como UUID, o en role como nombre
          let roleUuid = this.data.roleUuid ?? '';
          if (!roleUuid && this.data.role) {
            const byUuid = roles.find((r) => r.uuid === this.data!.role);
            const byName = roles.find((r) => r.role?.toLowerCase() === this.data!.role?.toLowerCase());
            roleUuid = (byUuid ?? byName)?.uuid ?? '';
          }

          // Resolver statusUuid: puede venir en statusUuid, en status como UUID, o en status como nombre
          let statusUuid = this.data.statusUuid ?? '';
          if (!statusUuid && this.data.status) {
            const byUuid = statuses.find((s) => s.uuid === this.data!.status);
            const byName = statuses.find((s) => s.status?.toLowerCase() === this.data!.status?.toLowerCase());
            statusUuid = (byUuid ?? byName)?.uuid ?? '';
          }

          this.userForm.patchValue({ roleUuid, statusUuid });
        }
      },
      error: () => (this.loadingCatalogs = false),
    });
  }

  close(): void {
    this.dialogRef.close();
  }

  save(): void {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }

    const value = this.userForm.value;

    if (this.isEditMode) {
      const body: UpdateUserRequest = {
        uuid:       this.data!.uuid,
        name:       value.name!,
        userName:   value.userName!,
        password:   value.password ?? '',
        email:      value.email!,
        telephone:  value.telephone!,
        roleUuid:   value.roleUuid!,
        statusUuid: value.statusUuid!,
        coins:      Number(value.coins),
      };
      this.dialogRef.close(body);
    } else {
      const body: CreateUserRequest = {
        name:       value.name!,
        userName:   value.userName!,
        password:   value.password!,
        email:      value.email!,
        telephone:  value.telephone!,
        roleUuid:   value.roleUuid!,
        statusUuid: value.statusUuid!,
        coins:      Number(value.coins),
      };
      this.dialogRef.close(body);
    }
  }

  onlyNumbers(event: Event, controlName: string): void {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/[^0-9]/g, '');
    this.userForm.get(controlName)?.setValue(input.value, { emitEvent: false });
  }
}