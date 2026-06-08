import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { WorkspacesApiService } from '../../../core/api/workspaces-api.service';
import type { Workspace, WorkspaceMember, WorkspaceRole } from '../../../core/models';

@Component({
  selector: 'tf-workspace-members',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './workspace-members.component.html',
  styleUrl: './workspace-members.component.css',
})
export class WorkspaceMembersComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly workspacesApi = inject(WorkspacesApiService);

  readonly roles: WorkspaceRole[] = ['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'];
  workspace = signal<Workspace | null>(null);
  members = signal<WorkspaceMember[]>([]);
  workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  isLoading = signal(false);
  errorMessage = signal('');
  successMessage = signal('');
  busyMemberId = signal<string | null>(null);

  constructor() {
  }

  ngOnInit() {
    this.load();
  }

  get canManageMembers(): boolean {
    return this.workspace()?.currentUserRole === 'OWNER' || this.workspace()?.currentUserRole === 'ADMIN';
  }

  load(): void {
    this.isLoading.set(false);
    this.errorMessage.set('');

    this.workspacesApi.getWorkspace(this.workspaceId).subscribe({
      next: (workspace) => {
        this.workspace.set(workspace);
        this.loadMembers();
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'load workspace'));
        this.isLoading.set(false);
      },
    });
  }

  updateRole(member: WorkspaceMember, role: WorkspaceRole): void {
    if (!this.canChangeMember(member)) {
      return;
    }

    this.busyMemberId.set(member.id);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.workspacesApi.updateMember(this.workspaceId, member.id, { role }).subscribe({
      next: (updatedMember) => {
        this.members.set(this.members().map((candidate) =>
          candidate.id === updatedMember.id ? updatedMember : candidate,
        ));
        this.successMessage.set('Member role updated.');
        this.busyMemberId.set(null);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'update member'));
        this.busyMemberId.set(null);
      },
    });
  }

  removeMember(member: WorkspaceMember): void {
    if (!this.canChangeMember(member)) {
      return;
    }

    this.busyMemberId.set(member.id);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.workspacesApi.removeMember(this.workspaceId, member.id).subscribe({
      next: () => {
        this.members.set(this.members().filter((candidate) => candidate.id !== member.id));
        this.successMessage.set('Member removed.');
        this.busyMemberId.set(null);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'remove member'));
        this.busyMemberId.set(null);
      },
    });
  }

  canChangeMember(member: WorkspaceMember): boolean {
    if (!this.workspace() || !this.canManageMembers) {
      return false;
    }

    return !(this.workspace()?.currentUserRole === 'ADMIN' && member.role === 'OWNER');
  }

  private loadMembers(): void {
    this.workspacesApi.getMembers(this.workspaceId).subscribe({
      next: (members) => {
        this.members.set(members);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'load members'));
        this.isLoading.set(false);
      },
    });
  }

  private toErrorMessage(error: unknown, action: string): string {
    if (error instanceof HttpErrorResponse && error.status === 403) {
      return 'You do not have permission to manage these members.';
    }

    if (error instanceof HttpErrorResponse && error.status === 404) {
      return 'Workspace member or workspace not found.';
    }

    return `Failed to ${action}. Try again in a moment.`;
  }
}
