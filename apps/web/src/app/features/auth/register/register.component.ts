import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthApiService } from '../../../core/api/auth-api.service';
import { AuthStateService } from '../../../core/auth/auth-state.service';
import type { RegisterRequest } from '../../../core/models';
import { NotificationService } from '../../../shared/services/notification.service';
import { ButtonComponent } from '../../../shared/ui/button/button.component';
import { CardComponent } from '../../../shared/ui/card/card.component';

@Component({
  selector: 'tf-register',
  standalone: true,
  imports: [ButtonComponent, CardComponent, CommonModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent {
  private readonly authApi = inject(AuthApiService);
  private readonly authState = inject(AuthStateService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly notifications = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly form = this.formBuilder.nonNullable.group({
    firstName: [''],
    lastName: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  errorMessage = '';
  isSubmitting = false;

  submit(): void {
    this.errorMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.authApi.register(this.toPayload()).pipe(
      finalize(() => {
        this.isSubmitting = false;
      }),
    ).subscribe({
      next: (response) => {
        this.authState.setAuth(response);
        this.notifications.success('Account created.');
        void this.router.navigateByUrl(this.getReturnUrl());
      },
      error: (error: unknown) => {
        this.errorMessage = this.toErrorMessage(error);
        this.notifications.error(this.errorMessage);
      },
    });
  }

  private toPayload(): RegisterRequest {
    const value = this.form.getRawValue();
    const payload: RegisterRequest = {
      email: value.email.trim(),
      password: value.password,
    };
    const firstName = value.firstName.trim();
    const lastName = value.lastName.trim();

    if (firstName) {
      payload.firstName = firstName;
    }

    if (lastName) {
      payload.lastName = lastName;
    }

    return payload;
  }

  private toErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 409) {
      return 'An account with this email already exists.';
    }

    if (error instanceof HttpErrorResponse && error.status === 400) {
      return 'Check the form fields, then try again.';
    }

    return 'Registration failed. Try again in a moment.';
  }

  private getReturnUrl(): string {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    const token = this.route.snapshot.queryParamMap.get('token');

    if (returnUrl === '/invitations/accept' && token) {
      return `${returnUrl}?token=${encodeURIComponent(token)}`;
    }

    return returnUrl && returnUrl.startsWith('/') ? returnUrl : '/workspaces';
  }
}
