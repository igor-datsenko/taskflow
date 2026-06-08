import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type {
  AddProjectMemberRequest,
  CreateProjectRequest,
  CreatedProject,
  Project,
  ProjectMember,
  ProjectSummary,
  UpdateProjectMemberRequest,
  UpdateProjectRequest,
} from '../models';

@Injectable({ providedIn: 'root' })
export class ProjectsApiService {
  private readonly http = inject(HttpClient);
  private readonly workspacesUrl = `${environment.apiUrl}/workspaces`;

  getProjects(workspaceId: string): Observable<ProjectSummary[]> {
    return this.http.get<ProjectSummary[]>(this.projectsUrl(workspaceId));
  }

  getProject(workspaceId: string, projectId: string): Observable<Project> {
    return this.http.get<Project>(`${this.projectsUrl(workspaceId)}/${projectId}`);
  }

  createProject(workspaceId: string, payload: CreateProjectRequest): Observable<CreatedProject> {
    return this.http.post<CreatedProject>(this.projectsUrl(workspaceId), payload);
  }

  updateProject(
    workspaceId: string,
    projectId: string,
    payload: UpdateProjectRequest,
  ): Observable<Project> {
    return this.http.patch<Project>(`${this.projectsUrl(workspaceId)}/${projectId}`, payload);
  }

  archiveProject(workspaceId: string, projectId: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${this.projectsUrl(workspaceId)}/${projectId}`);
  }

  getProjectMembers(workspaceId: string, projectId: string): Observable<ProjectMember[]> {
    return this.http.get<ProjectMember[]>(`${this.projectsUrl(workspaceId)}/${projectId}/members`);
  }

  addProjectMember(
    workspaceId: string,
    projectId: string,
    payload: AddProjectMemberRequest,
  ): Observable<ProjectMember> {
    return this.http.post<ProjectMember>(`${this.projectsUrl(workspaceId)}/${projectId}/members`, payload);
  }

  updateProjectMember(
    workspaceId: string,
    projectId: string,
    memberId: string,
    payload: UpdateProjectMemberRequest,
  ): Observable<ProjectMember> {
    return this.http.patch<ProjectMember>(
      `${this.projectsUrl(workspaceId)}/${projectId}/members/${memberId}`,
      payload,
    );
  }

  removeProjectMember(
    workspaceId: string,
    projectId: string,
    memberId: string,
  ): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(
      `${this.projectsUrl(workspaceId)}/${projectId}/members/${memberId}`,
    );
  }

  private projectsUrl(workspaceId: string): string {
    return `${this.workspacesUrl}/${workspaceId}/projects`;
  }
}
