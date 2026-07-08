import { Component, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { Router, RouterModule } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { addIcons } from 'ionicons';
import { settings, mailOutline, callOutline, logOutOutline } from 'ionicons/icons';
import { TucanButtonComponent } from '../tucan-button/tucan-button.component';
import { LoginModalComponent } from '../login-modal/login-modal.component';
import { RegisterModalComponent } from '../register-modal/register-modal.component';
import { AuthService } from 'src/app/core/services/auth';
import { AuthUser } from 'src/app/models/auth.models';
import { NavItem } from 'src/app/models/navIteam.model';

@Component({
  selector: 'app-main-header',
  standalone: true,
  imports: [
    CommonModule,
    IonicModule,
    RouterModule,
    MatDialogModule,
    TucanButtonComponent,
  ],
  templateUrl: './main-header.component.html',
  styleUrls: ['./main-header.component.scss'],
})
export class MainHeaderComponent {

  navItems: NavItem[] = [
    { label: 'Inicio',    route: '/'          },
    { label: 'Sorteos',   route: '/sorteos'   },
    { label: 'VIP',       route: '/vip'       },
    { label: 'Contacto',  route: '/contacto'  },
    { label: 'Historial', route: '/historial' },
  ];

  menuOpen = false;
  profileOpen = false;

  constructor(
    private dialog:  MatDialog,
    private authSvc: AuthService,
    private router:  Router,
  ) {
    addIcons({ settings, mailOutline, callOutline, logOutOutline });
  }

  get authUser(): AuthUser | null {
    return this.authSvc.getUser();
  }

  get userInitial(): string {
    return this.authUser?.name?.trim().charAt(0).toUpperCase() ?? '?';
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (!(event.target as HTMLElement).closest('.header-user')) {
      this.profileOpen = false;
    }
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  closeMenu(): void {
    this.menuOpen = false;
  }

  toggleProfile(event: Event): void {
    event.stopPropagation();
    this.profileOpen = !this.profileOpen;
  }

  logout(): void {
    this.authSvc.logout();
    this.profileOpen = false;
    this.router.navigate(['/']);
  }

  openLoginModal(): void {
    this.dialog.open(LoginModalComponent, {
      panelClass: 'tucan-login-dialog',
      backdropClass: 'tucan-dialog-backdrop',
      autoFocus: false,
      disableClose: true,
    });
  }

  openRegisterModal(): void {
    this.dialog.open(RegisterModalComponent, {
      panelClass: 'tucan-login-dialog',
      backdropClass: 'tucan-dialog-backdrop',
      autoFocus: false,
      disableClose: true,
    });
  }
}
