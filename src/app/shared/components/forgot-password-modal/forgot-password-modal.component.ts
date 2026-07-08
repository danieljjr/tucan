import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from 'src/app/core/services/auth';
import { ModalService } from 'src/app/core/services/modal.service';
import { TucanModalComponent } from '../tucan-modal/tucan-modal.component';

@Component({
  selector: 'app-forgot-password-modal',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    TucanModalComponent,
  ],
  templateUrl: './forgot-password-modal.component.html',
  styleUrls: ['./forgot-password-modal.component.scss'],
})
export class ForgotPasswordModalComponent {
  isShaking = false;
  isLoading = false;
  successMessage = '';
  errorMessage = '';

  forgotForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private dialogRef: MatDialogRef<ForgotPasswordModalComponent>,
    private authService: AuthService,
    private modalService: ModalService,
  ) {
    this.forgotForm = this.fb.group({
      username: ['', [Validators.required]],
      email:    ['', [Validators.required, Validators.email]],
    });
  }

  close(): void {
    this.dialogRef.close();
  }

  goToLogin(): void {
    this.dialogRef.close();
    this.modalService.openLogin();
  }

  submit(): void {
    if (this.forgotForm.invalid) {
      this.forgotForm.markAllAsTouched();
      this.triggerShake();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const { username, email } = this.forgotForm.value;

    this.authService.forgotPassword({ username, email }).subscribe({
      next: () => {
        this.isLoading = false;
        this.successMessage = 'Revisá tu correo para restablecer tu contraseña.';
      },
      error: () => {
        this.isLoading = false;
        this.errorMessage = 'No se encontró una cuenta con esos datos.';
        this.triggerShake();
      },
    });
  }

  triggerShake(): void {
    this.isShaking = true;
    setTimeout(() => (this.isShaking = false), 650);
  }

  hasError(controlName: string, errorName: string): boolean {
    const control = this.forgotForm.get(controlName);
    return !!(control && control.hasError(errorName) && (control.dirty || control.touched));
  }
}
