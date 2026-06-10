import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { TaskStatus } from '../models';

@Injectable({ providedIn: 'root' })
export class TaskStatusesApiService {
  private readonly http = inject(HttpClient);
  private readonly workspacesUrl = `${environment.apiUrl}/workspaces`;

  getStatuses(workspaceId: string, projectId: string): Observable<TaskStatus[]> {
    return this.http.get<TaskStatus[]>(this.statusesUrl(workspaceId, projectId));
  }

  private statusesUrl(workspaceId: string, projectId: string): string {
    return `${this.workspacesUrl}/${workspaceId}/projects/${projectId}/statuses`;
  }
}
