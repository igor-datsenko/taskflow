import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { CreateSprintRequest, Sprint, UpdateSprintRequest } from '../models';

@Injectable({ providedIn: 'root' })
export class SprintsApiService {
  private readonly http = inject(HttpClient);
  private readonly workspacesUrl = `${environment.apiUrl}/workspaces`;

  getSprints(workspaceId: string, projectId: string): Observable<Sprint[]> {
    return this.http.get<Sprint[]>(this.sprintsUrl(workspaceId, projectId));
  }

  getSprint(workspaceId: string, projectId: string, sprintId: string): Observable<Sprint> {
    return this.http.get<Sprint>(`${this.sprintsUrl(workspaceId, projectId)}/${sprintId}`);
  }

  createSprint(workspaceId: string, projectId: string, payload: CreateSprintRequest): Observable<Sprint> {
    return this.http.post<Sprint>(this.sprintsUrl(workspaceId, projectId), payload);
  }

  updateSprint(
    workspaceId: string,
    projectId: string,
    sprintId: string,
    payload: UpdateSprintRequest,
  ): Observable<Sprint> {
    return this.http.patch<Sprint>(`${this.sprintsUrl(workspaceId, projectId)}/${sprintId}`, payload);
  }

  cancelSprint(workspaceId: string, projectId: string, sprintId: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${this.sprintsUrl(workspaceId, projectId)}/${sprintId}`);
  }

  startSprint(workspaceId: string, projectId: string, sprintId: string): Observable<Sprint> {
    return this.http.post<Sprint>(`${this.sprintsUrl(workspaceId, projectId)}/${sprintId}/start`, {});
  }

  completeSprint(workspaceId: string, projectId: string, sprintId: string): Observable<Sprint> {
    return this.http.post<Sprint>(`${this.sprintsUrl(workspaceId, projectId)}/${sprintId}/complete`, {});
  }

  private sprintsUrl(workspaceId: string, projectId: string): string {
    return `${this.workspacesUrl}/${workspaceId}/projects/${projectId}/sprints`;
  }
}
