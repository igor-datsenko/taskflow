import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { WorkspacesApiService } from '../../../core/api/workspaces-api.service';
import type {
  CreateInvitationRequest,
  Workspace,
  WorkspaceInvitation,
  WorkspaceRole,
} from '../../../core/models';

@Component({
  selector: 'tf-workspace-invitations',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './workspace-invitations.component.html',
  styleUrl: './workspace-invitations.component.css',
})
export class WorkspaceInvitationsComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly workspacesApi = inject(WorkspacesApiService);

  readonly roles: WorkspaceRole[] = ['ADMIN', 'MEMBER', 'VIEWER'];
  readonly form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    role: ['MEMBER' as WorkspaceRole, [Validators.required]],
  });

  workspace = signal<Workspace | null>(null);
  invitations: WorkspaceInvitation[] = [];
  latestInvitation: WorkspaceInvitation | null = null;
  workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  isLoading = signal(false);
  isSubmitting = signal(false);
  errorMessage = '';
  successMessage = '';

  constructor() {}

  ngOnInit(): void {
    this.load();
  }

  get canInvite(): boolean {
    return this.workspace()?.currentUserRole === 'OWNER' || this.workspace()?.currentUserRole === 'ADMIN';
  }

  createInvitation(): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.latestInvitation = null;

    if (!this.canInvite) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.workspacesApi.createInvitation(this.workspaceId, this.toPayload()).subscribe({
      next: (invitation) => {
        this.latestInvitation = invitation;
        this.invitations = [invitation, ...this.invitations];
        this.form.patchValue({ email: '', role: 'MEMBER' });
        this.form.markAsPristine();
        this.form.markAsUntouched();
        this.successMessage = 'Invitation created.';
        this.isSubmitting.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage = this.toErrorMessage(error, 'create invitation');
        this.isSubmitting.set(false);
      },
    });
  }

  acceptLink(token: string): string {
    return `/invitations/accept?token=${encodeURIComponent(token)}`;
  }

  private load(): void {
    this.isLoading.set(true);
    this.errorMessage = '';

    this.workspacesApi.getWorkspace(this.workspaceId).subscribe({
      next: (workspace) => {
        console.log(workspace);
        this.workspace.set(workspace);
        this.loadInvitations();
      },
      error: (error: unknown) => {
        this.errorMessage = this.toErrorMessage(error, 'load workspace');
        this.isLoading.set(false);
      },
    });
  }

  private loadInvitations(): void {
    this.workspacesApi.getInvitations(this.workspaceId).subscribe({
      next: (invitations) => {
        this.invitations = invitations;
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage = this.toErrorMessage(error, 'load invitations');
        this.isLoading.set(false);
      },
    });
  }

  private toPayload(): CreateInvitationRequest {
    const value = this.form.getRawValue();

    return {
      email: value.email.trim().toLowerCase(),
      role: value.role,
    };
  }

  private toErrorMessage(error: unknown, action: string): string {
    if (error instanceof HttpErrorResponse && error.status === 403) {
      return 'You do not have permission to manage invitations.';
    }

    if (error instanceof HttpErrorResponse && error.status === 409) {
      return 'This user is already a member or has an active invitation.';
    }

    if (error instanceof HttpErrorResponse && error.status === 400) {
      return 'Check the invitation email and role.';
    }

    return `Failed to ${action}. Try again in a moment.`;
  }
}
