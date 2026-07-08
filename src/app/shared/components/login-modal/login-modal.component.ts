import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { combineLatest } from 'rxjs';
import { filter, switchMap, take } from 'rxjs/operators';

import { AuthService } from 'src/app/core/services/auth';
import { ModalService } from 'src/app/core/services/modal.service';
import { TucanModalComponent } from '../tucan-modal/tucan-modal.component';
import { AppState } from 'src/app/store/app.state';
import { selectMetadataLoaded, selectMetadataError, selectRoleNameByUuid } from 'src/app/store/metadata/metadata.selectors';
import { selectUserRoleUuid } from 'src/app/store/auth/auth.selectors';

@Component({
  selector: 'app-login-modal',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    TucanModalComponent,
  ],
  templateUrl: './login-modal.component.html',
  styleUrls: ['./login-modal.component.scss'],
})
export class LoginModalComponent {
  loginForm: FormGroup;
  isShaking = false;

  constructor(
    private fb:          FormBuilder,
    private dialogRef:   MatDialogRef<LoginModalComponent>,
    private authService: AuthService,
    private router:      Router,
    private modalService: ModalService,
    private store:       Store<AppState>,
  ) {
    this.loginForm = this.fb.group({
      username: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  close(): void { this.dialogRef.close(); }

  goToRegister(): void {
    this.dialogRef.close();
    this.modalService.openRegister();
  }

  goToForgotPassword(): void {
    this.dialogRef.close();
    this.modalService.openForgotPassword();
  }

  login(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.triggerShake();
      return;
    }

    this.authService.login({
      userName: this.loginForm.value.username,
      password: this.loginForm.value.password,
    }).subscribe({
      next: () => {
        this.dialogRef.close();

        // Espera a que la metadata cargue O falle — nunca colgamos al usuario
        combineLatest([
          this.store.select(selectMetadataLoaded),
          this.store.select(selectMetadataError),
        ]).pipe(
          filter(([loaded, error]) => loaded || !!error),
          take(1),
          switchMap(() => this.store.select(selectUserRoleUuid).pipe(take(1))),
          switchMap(roleUuid => this.store.select(selectRoleNameByUuid(roleUuid)).pipe(take(1))),
        ).subscribe({
          next: roleName => {
            this.router.navigate([roleName === 'customer' ? '/' : '/backoffice']);
          },
          error: () => this.router.navigate(['/backoffice']),
        });
      },
      error: () => this.triggerShake(),
    });
  }

  triggerShake(): void {
    this.isShaking = true;
    setTimeout(() => (this.isShaking = false), 650);
  }

  hasError(controlName: string, errorName: string): boolean {
    const control = this.loginForm.get(controlName);
    return !!(control && control.hasError(errorName) && (control.dirty || control.touched));
  }
}
