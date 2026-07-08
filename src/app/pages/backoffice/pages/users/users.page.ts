import { Component, OnInit } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { UserFormDialogComponent } from './user-form-dialog/user-form-dialog.component';
import { UserService } from 'src/app/core/services/user.service';
import { AdminUser, CreateUserRequest, Role, UpdateUserRequest, UserStatus } from 'src/app/models/user.models';
import { TucanTableCardComponent } from 'src/app/shared/components/tucan-table-card/tucan-table-card.component';
import { TucanActionButtonsComponent } from 'src/app/shared/components/tucan-action-buttons/tucan-action-buttons.component';
import { TucanConfirmDialogComponent } from 'src/app/shared/components/tucan-confirm-dialog/tucan-confirm-dialog.component';
import { TucanSelectComponent, TucanSelectOption } from 'src/app/shared/components/tucan-select/tucan-select.component';
import { AuthService } from 'src/app/core/services/auth';
import { ToastService } from 'src/app/core/services/toast.service';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule, MatTableModule, MatIconModule, MatDialogModule, MatProgressSpinnerModule, MatTooltipModule, TucanTableCardComponent, TucanActionButtonsComponent, TucanSelectComponent],
  templateUrl: './users.page.html',
  styleUrls: ['./users.page.scss'],
})
export class UsersPage implements OnInit {
  displayedColumns: string[] = ['name', 'userName', 'email', 'telephone', 'role', 'status', 'coins', 'actions'];
  users: AdminUser[] = [];
  filteredUsers: AdminUser[] = [];
  loading = false;
  error = '';
  statuses: UserStatus[] = [];
  roles:    Role[]        = [];

  selectedStatusUuid = '';
  selectedRoleUuid   = '';

  get statusOptions(): TucanSelectOption[] {
    return [
      { value: '', label: 'Todos los estados' },
      ...this.statuses.map(s => ({ value: s.uuid, label: s.status })),
    ];
  }

  get roleOptions(): TucanSelectOption[] {
    return [
      { value: '', label: 'Todos los roles' },
      ...this.roles.map(r => ({ value: r.uuid, label: r.role })),
    ];
  }

  constructor(
    private dialog:       MatDialog,
    private userService:  UserService,
    private authService:  AuthService,
    private toast:        ToastService,
  ) {}

  ngOnInit(): void {
    this.loading = true;
    this.error   = '';

    const loggedUser = this.authService.getUser();

    forkJoin({
      roles:    this.userService.ensureRoles(),
      statuses: this.userService.ensureStatuses(),
    }).subscribe({
      next: ({ roles, statuses }) => {
        this.roles    = roles;
        this.statuses = statuses;

        const matched = roles.find(r => r.role?.toLowerCase() === loggedUser?.role?.toLowerCase());
        this.selectedRoleUuid = matched?.uuid ?? '';

        const active = statuses.find(s => s.status?.toLowerCase() === 'active' || s.status?.toLowerCase() === 'activo');
        this.selectedStatusUuid = active?.uuid ?? '';

        this.loadUsers();
      },
      error: () => {
        this.loading = false;
        this.toast.error('Error al cargar la configuración.');
      },
    });
  }

  loadUsers(): void {
    this.loading = true;
    this.error   = '';

    this.userService.getUsers(
      this.selectedRoleUuid   || undefined,
      this.selectedStatusUuid || undefined,
    ).subscribe({
      next: (users) => {
        this.users         = users;
        this.filteredUsers = users;
        this.loading       = false;
      },
      error: () => {
        this.loading = false;
        this.toast.error('Error al cargar los usuarios.');
      },
    });
  }

  createUser(): void {
    const dialogRef = this.dialog.open(UserFormDialogComponent, {
      width: '520px',
      panelClass: 'tucan-admin-dialog',
      data: null,
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((body: CreateUserRequest | undefined) => {
      if (!body) return;
      this.userService.createUser(body).subscribe({
        next:  () => { this.toast.success('Usuario creado exitosamente.'); this.loadUsers(); },
        error: () => this.toast.error('Error al crear el usuario.'),
      });
    });
  }

  updateUser(user: AdminUser): void {
    const dialogRef = this.dialog.open(UserFormDialogComponent, {
      width: '520px',
      panelClass: 'tucan-admin-dialog',
      data: user,
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((body: UpdateUserRequest | undefined) => {
      if (!body) return;
      this.userService.updateUser({ ...body, uuid: user.uuid }).subscribe({
        next:  () => { this.toast.success('Usuario actualizado.'); this.loadUsers(); },
        error: () => this.toast.error('Error al actualizar el usuario.'),
      });
    });
  }

  onFilterChange(): void { this.loadUsers(); }

  filterUsers(term: string): void {
    this.filteredUsers = !term
      ? this.users
      : this.users.filter(u => [u.name, u.userName, u.email].some(f => f?.toLowerCase().includes(term)));
  }

  deleteUser(user: AdminUser): void {
    this.dialog.open(TucanConfirmDialogComponent, {
      panelClass: 'tucan-confirm-panel',
      data: { message: `el usuario "${user.name || user.userName}"` },
    }).afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.userService.deleteUser(user.uuid).subscribe({
        next:  () => { this.toast.success('Usuario eliminado.'); this.loadUsers(); },
        error: () => this.toast.error('Error al eliminar el usuario.'),
      });
    });
  }

  resolveRole(user: AdminUser): string {
    if (user.roleUuid) { const f = this.roles.find(r => r.uuid === user.roleUuid); if (f) return f.role; }
    if (user.role)     { const f = this.roles.find(r => r.uuid === user.role);     if (f) return f.role; return user.role; }
    return '—';
  }

  resolveStatus(user: AdminUser): string {
    if (user.statusUuid) { const f = this.statuses.find(s => s.uuid === user.statusUuid); if (f) return f.status; }
    if (user.status)     { const f = this.statuses.find(s => s.uuid === user.status);     if (f) return f.status; return user.status; }
    return '—';
  }

  statusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'active':   return '';
      case 'waiting':  return 'waiting';
      case 'disabled': return 'disabled';
      case 'deleted':  return 'deleted';
      default:         return 'inactive';
    }
  }

  registerUser(user: AdminUser): void {
    const dialogRef = this.dialog.open(UserFormDialogComponent, {
      width: '520px',
      panelClass: 'tucan-admin-dialog',
      data: user,
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((body: UpdateUserRequest | undefined) => {
      if (!body) return;
      this.userService.registerByUser(body).subscribe({
        next:  () => { this.toast.success('Usuario registrado exitosamente.'); this.loadUsers(); },
        error: () => this.toast.error('Error al registrar el usuario.'),
      });
    });
  }
}
