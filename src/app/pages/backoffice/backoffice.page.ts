import { Component, ElementRef, OnInit, HostListener, ViewChild } from '@angular/core';
import { NavigationStart, Router, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { forkJoin } from 'rxjs';
import { AuthService } from 'src/app/core/services/auth';
import { UserService } from 'src/app/core/services/user.service';
import { ToastService } from 'src/app/core/services/toast.service';
import { LoadingService } from 'src/app/core/services/loading.service';
import { AuthUser } from 'src/app/models/auth.models';
import { Role, UserStatus } from 'src/app/models/user.models';



interface BackofficeMenuItem {
  label: string;
  icon: string;
  route: string;
  active?: boolean;
}

interface BackofficeUser {
  name: string;
  userName: string;
  uuid: string;
  role: string;
  status: string;
  email: string;
  telephone: string;
  coins: number;
  imgUrl?: string;
}

@Component({
  selector: 'app-backoffice',
  standalone: true,
  imports: [RouterModule, MatIconModule, CommonModule],
  templateUrl: './backoffice.page.html',
  styleUrls: ['./backoffice.page.scss'],
})
export class BackofficePage implements OnInit {
  @ViewChild('avatarFileInput') avatarFileInput!: ElementRef<HTMLInputElement>;

  sidebarCollapsed = false;
  profileOpen = false;

  user!: BackofficeUser;

  private roles:    Role[]        = [];
  private statuses: UserStatus[]  = [];

  constructor(
    private authService: AuthService,
    private userService: UserService,
    private toast: ToastService,
    private loading: LoadingService,
    private router: Router,
    private el: ElementRef<HTMLElement>,
  ) {
    // Quita el foco antes de que Ionic aplique aria-hidden en transiciones de página
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        (document.activeElement as HTMLElement)?.blur();
      }
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.sidebar-header')) {
      this.profileOpen = false;
    }
  }

  private readonly allMenuItems: BackofficeMenuItem[] = [
    { label: 'Usuarios',        icon: 'group',               route: 'usuarios'       },
    { label: 'Sorteos',         icon: 'confirmation_number', route: 'sorteos'        },
    { label: 'Reportes',        icon: 'bar_chart',           route: 'reportes'       },
    { label: 'Banners',         icon: 'image',               route: 'banners'        },
    { label: 'Clientes',        icon: 'badge',               route: 'clientes'       },
    { label: 'Cartones',        icon: 'grid_on',             route: 'cartones'       },
    { label: 'Consola',         icon: 'tune',                route: 'consola'        },
  ];

  menuItems: BackofficeMenuItem[] = [];

  ngOnInit(): void {
    const authUser = this.authService.getUser();
    if (!authUser) return;

    // Mostrar datos básicos mientras carga el catálogo
    this.user = this.mapAuthUserToBackofficeUser(authUser);

    forkJoin({
      roles:    this.userService.ensureRoles(),
      statuses: this.userService.ensureStatuses(),
    }).subscribe({
      next: ({ roles, statuses }) => {
        this.roles    = roles;
        this.statuses = statuses;

        const resolvedRole   = this.resolveRole(authUser.role);
        const resolvedStatus = this.resolveStatus(authUser.status);

        this.user = { ...this.user, role: resolvedRole, status: resolvedStatus };
        this.setupMenu(resolvedRole);
      },
      error: () => {
        this.setupMenu(authUser.role ?? '');
      },
    });
  }

  /** Resuelve el nombre del role a partir de un UUID o nombre raw — igual que users.page.ts */
  resolveRole(raw: string): string {
    if (!raw) return '—';
    const found = this.roles.find((r) => r.uuid === raw)
               ?? this.roles.find((r) => r.role?.toLowerCase() === raw.toLowerCase());
    return found?.role ?? raw;
  }

  /** Resuelve el nombre del status a partir de un UUID o nombre raw — igual que users.page.ts */
  resolveStatus(raw: string): string {
    if (!raw) return '—';
    const found = this.statuses.find((s) => s.uuid === raw)
               ?? this.statuses.find((s) => s.status?.toLowerCase() === raw.toLowerCase());
    return found?.status ?? raw;
  }

  private setupMenu(role: string): void {
    const r = role.toLowerCase();
    if (r === 'cashier') {
      this.menuItems = [
        { label: 'Clientes', icon: 'badge', route: 'clientes', active: true },
      ];
      this.router.navigate(['/backoffice/clientes']);
    } else if (r === 'broadcaster') {
      this.menuItems = [
        { label: 'Consola', icon: 'tune', route: 'consola', active: true },
      ];
      this.router.navigate(['/backoffice/consola']);
    } else {
      this.menuItems = this.allMenuItems.map((item, i) => ({ ...item, active: i === 0 }));
    }
  }

  get userInitial(): string {
    return this.user?.name?.trim().charAt(0).toUpperCase() ?? '?';
  }

  triggerAvatarUpload(): void {
    this.avatarFileInput.nativeElement.click();
  }

  async onAvatarFileSelected(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    (event.target as HTMLInputElement).value = '';

    await this.loading.show('Subiendo foto...');

    this.userService.setUserImage(this.user.uuid, file).subscribe({
      next: async (res) => {
        const imgUrl = res?.imgUrl ?? '';
        this.user = { ...this.user, imgUrl };
        const authUser = this.authService.getUser();
        if (authUser) {
          this.authService.setSession({ ...authUser, imgUrl });
        }
        await this.loading.hide();
        this.toast.success('Foto de perfil actualizada.');
      },
      error: async () => {
        await this.loading.hide();
        this.toast.error('No se pudo actualizar la foto.');
      },
    });
  }

  private mapAuthUserToBackofficeUser(authUser: AuthUser): BackofficeUser {
    return {
      name:      authUser.name,
      userName:  authUser.userName,
      uuid:      authUser.uuid,
      role:      authUser.role,
      status:    authUser.status,
      email:     authUser.email,
      telephone: authUser.telephone,
      coins:     authUser.coins,
      imgUrl:    authUser.imgUrl,
    };
  }

  toggleProfile(event: Event): void {
    event.stopPropagation();
    this.profileOpen = !this.profileOpen;
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  selectItem(selectedItem: BackofficeMenuItem): void {
    this.menuItems = this.menuItems.map((item) => ({
      ...item,
      active: item.label === selectedItem.label,
    }));

    this.router.navigate(['/backoffice', selectedItem.route]);
  }
}
