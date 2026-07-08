import { Component, OnInit } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ClientFormDialogComponent } from './client-form-dialog/client-form-dialog.component';
import { UserFormDialogComponent } from '../users/user-form-dialog/user-form-dialog.component';
import { UserService } from 'src/app/core/services/user.service';
import { AdminUser, CreateUserRequest, Role, UpdateUserRequest, UserStatus } from 'src/app/models/user.models';
import { TucanTableCardComponent } from 'src/app/shared/components/tucan-table-card/tucan-table-card.component';
import { TucanActionButtonsComponent } from 'src/app/shared/components/tucan-action-buttons/tucan-action-buttons.component';
import { TucanConfirmDialogComponent } from 'src/app/shared/components/tucan-confirm-dialog/tucan-confirm-dialog.component';
import { AuthService } from 'src/app/core/services/auth';
import { ToastService } from 'src/app/core/services/toast.service';

@Component({
  selector: 'app-clients',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatIconModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    TucanTableCardComponent,
    TucanActionButtonsComponent,
    MatTooltipModule,
  ],
  templateUrl: './clients.page.html',
  styleUrls: ['./clients.page.scss'],
})
export class ClientsPage implements OnInit {
  displayedColumns: string[] = ['name', 'email', 'telephone', 'status', 'actions'];
  clients: AdminUser[] = [];
  filteredClients: AdminUser[] = [];
  loading = false;
  error = '';
  canDelete = false;
  canEdit   = false;
  statuses: UserStatus[] = [];

  roles:    Role[]        = [];
  isCashier = false;
  selectedClient: AdminUser | null = null;

  constructor(
    private dialog: MatDialog,
    private userService: UserService,
    private authService: AuthService,
    private router: Router,
    private toast: ToastService,
  ) {}

  private waitingStatusUuid  = '';
  private activeStatusUuid   = '';
  private currentRole        = '';
  private currentUserUuid    = '';

  selectedClientStatus: 'active' | 'waiting' = 'active';

  ngOnInit(): void {
    const authUser = this.authService.getUser();
    this.currentUserUuid = authUser?.uuid ?? '';

    forkJoin({
      statuses: this.userService.ensureStatuses(),
      roles:    this.userService.ensureRoles(),
    }).subscribe({
      next: ({ statuses, roles }) => {
        this.statuses = statuses;
        this.roles    = roles;

        // Resolver nombre del rol desde UUID o nombre crudo
        const rawRole = authUser?.role ?? '';
        const byUuid  = roles.find((r) => r.uuid === rawRole);
        const byName  = roles.find((r) => r.role?.toLowerCase() === rawRole.toLowerCase());
        const resolvedRole = ((byUuid ?? byName)?.role ?? rawRole).toLowerCase();

        this.currentRole = resolvedRole;
        this.isCashier   = resolvedRole === 'cashier';
        this.canDelete   = ['super admin', 'admin', 'cashier'].includes(resolvedRole);
        this.canEdit     = ['super admin', 'admin', 'cashier'].includes(resolvedRole);

        const waiting = statuses.find(
          (s) => s.status?.toLowerCase() === 'waiting' || s.status?.toLowerCase() === 'espera'
        );
        this.waitingStatusUuid = waiting?.uuid ?? '';

        const active = statuses.find(
          (s) => s.status?.toLowerCase() === 'active' || s.status?.toLowerCase() === 'activo'
        );
        this.activeStatusUuid = active?.uuid ?? '';

        this.loadClients();
      },
      error: () => {
        this.toast.error('Error al cargar la configuración.');
        this.loading = false;
      },
    });
  }

  loadClients(): void {
    this.loading = true;
    this.error   = '';

    const cashierStatusUuid = this.selectedClientStatus === 'active'
      ? this.activeStatusUuid
      : this.waitingStatusUuid;

    const request$ = this.currentRole === 'cashier'
      ? this.userService.getUsersByCashier(this.currentUserUuid, cashierStatusUuid)
      : this.userService.getUsers(undefined, this.waitingStatusUuid);

    request$.subscribe({
      next: (users) => {
        this.clients         = users;
        this.filteredClients = users;
        this.loading         = false;
      },
      error: () => {
        this.toast.error('Error al cargar los clientes.');
        this.loading = false;
      },
    });
  }

  createClient(): void {
    const dialogRef = this.dialog.open(ClientFormDialogComponent, {
      width: '460px',
      panelClass: 'tucan-admin-dialog',
      data: { client: null, lockRoleToCustomer: this.isCashier },
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((body: CreateUserRequest | undefined) => {
      if (!body) return;
      this.userService.createUser(body).subscribe({
        next:  () => {
          this.toast.success('Cliente creado exitosamente.');
          this.sendCredentialsWhatsapp(body);
          this.loadClients();
        },
        error: () => this.toast.error('Error al crear el cliente.'),
      });
    });
  }

  /** Abre WhatsApp del cliente con sus credenciales recién creadas */
  private sendCredentialsWhatsapp(body: CreateUserRequest): void {
    const phone = `506${body.telephone}`; // Costa Rica (8 dígitos)
    const message =
      `¡Hola, ${body.name}! \u{1F389}\n\n` +
      `Tu cuenta en *Tucán de Oro* \u{1F99C} ya está lista. Estas son tus credenciales de acceso:\n\n` +
      `\u{1F464} *Usuario:* ${body.userName}\n` +
      `\u{1F511} *Contraseña:* ${body.password}\n\n` +
      `Te recomendamos guardarlas en un lugar seguro. \u{1F512}\n` +
      `¡Mucha suerte y a jugar! \u{1F340}\u{1F3B1}`;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
  }

  updateClient(client: AdminUser): void {
    const dialogRef = this.dialog.open(ClientFormDialogComponent, {
      width: '460px',
      panelClass: 'tucan-admin-dialog',
      data: { client },
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((body: UpdateUserRequest | undefined) => {
      if (!body) return;
      this.userService.updateUser(body).subscribe({
        next:  () => { this.toast.success('Cliente actualizado.'); this.loadClients(); },
        error: () => this.toast.error('Error al actualizar el cliente.'),
      });
    });
  }

  filterClients(term: string): void {
    this.filteredClients = !term
      ? this.clients
      : this.clients.filter((c) =>
          [c.name, c.email, c.telephone].some((f) => f?.toLowerCase().includes(term))
        );
  }

  deleteClient(client: AdminUser): void {
    this.dialog.open(TucanConfirmDialogComponent, {
      panelClass: 'tucan-confirm-panel',
      data: { message: `el cliente "${client.name}"` },
    }).afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.userService.deleteUser(client.uuid).subscribe({
        next:  () => { this.toast.success('Cliente eliminado.'); this.loadClients(); },
        error: () => this.toast.error('Error al eliminar el cliente.'),
      });
    });
  }

  resolveRole(client: AdminUser): string {
    if (client.roleUuid) {
      const found = this.roles.find((r) => r.uuid === client.roleUuid);
      if (found) return found.role;
    }
    if (client.role) {
      const found = this.roles.find((r) => r.uuid === client.role);
      if (found) return found.role;
      return client.role;
    }
    return '—';
  }

  resolveStatus(client: AdminUser): string {
    if (client.statusUuid) {
      const found = this.statuses.find((s) => s.uuid === client.statusUuid);
      if (found) return found.status;
    }
    if (client.status) {
      const found = this.statuses.find((s) => s.uuid === client.status);
      if (found) return found.status;
      return client.status;
    }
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

  isWaiting(client: AdminUser): boolean {
    if (this.isCashier) return false;
    const status = this.resolveStatus(client).toLowerCase();
    return status === 'waiting' || status === 'espera';
  }

  selectClient(client: AdminUser): void {
    if (!this.isCashier) return;
    this.selectedClient = this.selectedClient?.uuid === client.uuid ? null : client;
  }

  onStatusToggle(status: 'active' | 'waiting'): void {
    if (this.selectedClientStatus === status) return;
    this.selectedClientStatus = status;
    this.selectedClient = null;
    this.loadClients();
  }

  goToCartones(client: AdminUser): void {
    this.router.navigate(['/backoffice/ver-cartones'], {
      state: { client },
    });
  }

  goToAssign(client?: AdminUser): void {
    const target = client ?? this.selectedClient;
    if (!target) return;
    this.router.navigate(['/backoffice/asignar-sorteo'], {
      state: { client: target },
    });
  }

  registerClient(client: AdminUser): void {
    const dialogRef = this.dialog.open(UserFormDialogComponent, {
      width: '520px',
      panelClass: 'tucan-admin-dialog',
      data: client,
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((body: UpdateUserRequest | undefined) => {
      if (!body) return;
      this.userService.registerByUser(body).subscribe({
        next:  () => { this.toast.success('Cliente registrado exitosamente.'); this.loadClients(); },
        error: () => this.toast.error('Error al registrar el cliente.'),
      });
    });
  }
}
