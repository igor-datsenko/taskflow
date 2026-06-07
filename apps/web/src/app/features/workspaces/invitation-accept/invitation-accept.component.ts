import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import {Component, inject, signal} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { WorkspacesApiService } from '../../../core/api/workspaces-api.service';
import { INVITATION_TOKEN_KEY } from '../../../core/guards/invitation-accept.guard';
import type { WorkspaceInvitation } from '../../../core/models';

@Component({
  selector: 'tf-invitation-accept',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './invitation-accept.component.html',
  styleUrl: './invitation-accept.component.css',
})
export class InvitationAcceptComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly workspacesApi = inject(WorkspacesApiService);

  invitation: WorkspaceInvitation | null = null;
  isLoading = signal(false);
  errorMessage = signal('');

  constructor() {
  }

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token') ?? localStorage.getItem(INVITATION_TOKEN_KEY);

    if (!token) {
      this.errorMessage.set('Invitation token is missing.');
    } else {
      this.acceptInvitation(token);
    }
  }

  private acceptInvitation(token: string): void {
    this.isLoading.set(true);
    this.workspacesApi.acceptInvitation(token).subscribe({
      next: (invitation) => {
        localStorage.removeItem(INVITATION_TOKEN_KEY);
        this.invitation = invitation;
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error));
        this.isLoading.set(false);
      },
    });
  }

  private toErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 403) {
      return 'This invitation does not match your account email.';
    }

    if (error instanceof HttpErrorResponse && error.status === 404) {
      return 'Invitation was not found or has already been accepted.';
    }

    if (error instanceof HttpErrorResponse && error.status === 400) {
      return 'This invitation is invalid or expired.';
    }

    if (error instanceof HttpErrorResponse && error.status === 409) {
      return 'You are already a member of this workspace.';
    }

    return 'Failed to accept invitation. Try again in a moment.';
  }
}
