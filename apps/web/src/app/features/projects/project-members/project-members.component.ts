import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { ProjectsApiService } from '../../../core/api/projects-api.service';
import { WorkspacesApiService } from '../../../core/api/workspaces-api.service';
import type { Project, ProjectMember, ProjectRole, WorkspaceMember } from '../../../core/models';

@Component({
  selector: 'tf-project-members',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './project-members.component.html',
  styleUrl: './project-members.component.css',
})
export class ProjectMembersComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly projectsApi = inject(ProjectsApiService);
  private readonly workspacesApi = inject(WorkspacesApiService);

  readonly roles: ProjectRole[] = ['OWNER', 'EDITOR', 'VIEWER'];
  readonly workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';

  project = signal<Project | null>(null);
  members = signal<ProjectMember[]>([]);
  workspaceMembers = signal<WorkspaceMember[]>([]);
  isLoading = signal(false);
  isAdding = signal(false);
  errorMessage = signal('');
  successMessage = signal('');
  busyMemberId = signal<string | null>(null);
  selectedUserId = '';
  selectedRole: ProjectRole = 'VIEWER';

  availableWorkspaceMembers = computed(() => {
    const projectMemberEmails = new Set(this.members().map((member) => member.email));

    return this.workspaceMembers().filter((member) => !projectMemberEmails.has(member.email));
  });

  ngOnInit(): void {
    this.load();
  }

  get canAddMembers(): boolean {
    return this.project()?.currentUserRole === 'OWNER' || this.project()?.currentUserRole === 'EDITOR';
  }

  get canManageRoles(): boolean {
    return this.project()?.currentUserRole === 'OWNER';
  }

  load(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    forkJoin({
      project: this.projectsApi.getProject(this.workspaceId, this.projectId),
      members: this.projectsApi.getProjectMembers(this.workspaceId, this.projectId),
      workspaceMembers: this.workspacesApi.getMembers(this.workspaceId),
    }).subscribe({
      next: ({ project, members, workspaceMembers }) => {
        this.project.set(project);
        this.members.set(members);
        this.workspaceMembers.set(workspaceMembers);
        this.selectedUserId = this.availableWorkspaceMembers()[0]?.userId ?? '';
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'load members'));
        this.isLoading.set(false);
      },
    });
  }

  addMember(): void {
    if (!this.canAddMembers || !this.selectedUserId) {
      return;
    }

    this.isAdding.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.projectsApi.addProjectMember(this.workspaceId, this.projectId, {
      userId: this.selectedUserId,
      role: this.selectedRole,
    }).pipe(
      finalize(() => {
        this.isAdding.set(false);
      }),
    ).subscribe({
      next: (member) => {
        this.members.set([...this.members(), member]);
        this.selectedUserId = this.availableWorkspaceMembers()[0]?.userId ?? '';
        this.selectedRole = 'VIEWER';
        this.successMessage.set('Project member added.');
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'add member'));
      },
    });
  }

  updateRole(member: ProjectMember, role: ProjectRole): void {
    if (!this.canChangeRole(member, role) || role === member.role) {
      return;
    }

    this.busyMemberId.set(member.id);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.projectsApi.updateProjectMember(this.workspaceId, this.projectId, member.id, { role }).subscribe({
      next: (updatedMember) => {
        this.members.set(this.members().map((candidate) =>
          candidate.id === updatedMember.id ? updatedMember : candidate,
        ));
        this.successMessage.set('Project member role updated.');
        this.busyMemberId.set(null);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'update member'));
        this.busyMemberId.set(null);
      },
    });
  }

  removeMember(member: ProjectMember): void {
    if (!this.canRemoveMember(member)) {
      return;
    }

    this.busyMemberId.set(member.id);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.projectsApi.removeProjectMember(this.workspaceId, this.projectId, member.id).subscribe({
      next: () => {
        this.members.set(this.members().filter((candidate) => candidate.id !== member.id));
        this.successMessage.set('Project member removed.');
        this.busyMemberId.set(null);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'remove member'));
        this.busyMemberId.set(null);
      },
    });
  }

  canChangeRole(member: ProjectMember, nextRole: ProjectRole): boolean {
    if (!this.canManageRoles) {
      return false;
    }

    return !(member.role === 'OWNER' && nextRole !== 'OWNER' && this.ownerCount() <= 1);
  }

  canRemoveMember(member: ProjectMember): boolean {
    if (!this.canManageRoles) {
      return false;
    }

    return !(member.role === 'OWNER' && this.ownerCount() <= 1);
  }

  private ownerCount(): number {
    return this.members().filter((member) => member.role === 'OWNER').length;
  }

  private toErrorMessage(error: unknown, action: string): string {
    if (error instanceof HttpErrorResponse && error.status === 403) {
      return 'You do not have permission to manage project members, or the last owner cannot be changed.';
    }

    if (error instanceof HttpErrorResponse && error.status === 409) {
      return 'This user is already a project member.';
    }

    if (error instanceof HttpErrorResponse && error.status === 404) {
      return 'Project or project member not found.';
    }

    if (error instanceof HttpErrorResponse && error.status === 400) {
      return 'Check the selected member and role.';
    }

    return `Failed to ${action}. Try again in a moment.`;
  }
}
