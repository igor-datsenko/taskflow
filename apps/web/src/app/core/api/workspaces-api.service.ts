import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type {
  AcceptInvitationRequest,
  CreateInvitationRequest,
  CreateWorkspaceRequest,
  UpdateWorkspaceMemberRequest,
  UpdateWorkspaceRequest,
  Workspace,
  WorkspaceInvitation,
  WorkspaceMember,
  WorkspaceSummary,
} from '../models';

@Injectable({ providedIn: 'root' })
export class WorkspacesApiService {
  private readonly http = inject(HttpClient);
  private readonly workspacesUrl = `${environment.apiUrl}/workspaces`;

  getWorkspaces(): Observable<WorkspaceSummary[]> {
    return this.http.get<WorkspaceSummary[]>(this.workspacesUrl);
  }

  getWorkspace(workspaceId: string): Observable<Workspace> {
    return this.http.get<Workspace>(`${this.workspacesUrl}/${workspaceId}`);
  }

  createWorkspace(payload: CreateWorkspaceRequest): Observable<Workspace> {
    return this.http.post<Workspace>(this.workspacesUrl, payload);
  }

  updateWorkspace(workspaceId: string, payload: UpdateWorkspaceRequest): Observable<Workspace> {
    return this.http.patch<Workspace>(`${this.workspacesUrl}/${workspaceId}`, payload);
  }

  deleteWorkspace(workspaceId: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${this.workspacesUrl}/${workspaceId}`);
  }

  getMembers(workspaceId: string): Observable<WorkspaceMember[]> {
    return this.http.get<WorkspaceMember[]>(`${this.workspacesUrl}/${workspaceId}/members`);
  }

  updateMember(
    workspaceId: string,
    memberId: string,
    payload: UpdateWorkspaceMemberRequest,
  ): Observable<WorkspaceMember> {
    return this.http.patch<WorkspaceMember>(
      `${this.workspacesUrl}/${workspaceId}/members/${memberId}`,
      payload,
    );
  }

  removeMember(workspaceId: string, memberId: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(
      `${this.workspacesUrl}/${workspaceId}/members/${memberId}`,
    );
  }

  createInvitation(
    workspaceId: string,
    payload: CreateInvitationRequest,
  ): Observable<WorkspaceInvitation> {
    return this.http.post<WorkspaceInvitation>(
      `${this.workspacesUrl}/${workspaceId}/invitations`,
      payload,
    );
  }

  getInvitations(workspaceId: string): Observable<WorkspaceInvitation[]> {
    return this.http.get<WorkspaceInvitation[]>(`${this.workspacesUrl}/${workspaceId}/invitations`);
  }

  acceptInvitation(token: string): Observable<WorkspaceInvitation> {
    const payload: AcceptInvitationRequest = { token };

    return this.http.post<WorkspaceInvitation>(`${this.workspacesUrl}/invitations/accept`, payload);
  }
}
