import { Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';

const DIALOG_CONFIG = {
  panelClass: 'tucan-login-dialog',
  backdropClass: 'tucan-dialog-backdrop',
  autoFocus: false,
  disableClose: true,
};

@Injectable({ providedIn: 'root' })
export class ModalService {
  constructor(private dialog: MatDialog) {}

  openLogin(): void {
    import('src/app/shared/components/login-modal/login-modal.component').then((m) => {
      this.dialog.open(m.LoginModalComponent, DIALOG_CONFIG);
    });
  }

  openRegister(): void {
    import('src/app/shared/components/register-modal/register-modal.component').then((m) => {
      this.dialog.open(m.RegisterModalComponent, DIALOG_CONFIG);
    });
  }

  openForgotPassword(): void {
    import('src/app/shared/components/forgot-password-modal/forgot-password-modal.component').then((m) => {
      this.dialog.open(m.ForgotPasswordModalComponent, DIALOG_CONFIG);
    });
  }
}
