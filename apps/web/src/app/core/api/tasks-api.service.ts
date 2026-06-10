import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type {
  AssignTaskRequest,
  CreateTaskRequest,
  MoveTaskRequest,
  Task,
  TaskFilters,
  UpdateTaskRequest,
} from '../models';

@Injectable({ providedIn: 'root' })
export class TasksApiService {
  private readonly http = inject(HttpClient);
  private readonly workspacesUrl = `${environment.apiUrl}/workspaces`;

  getTasks(workspaceId: string, projectId: string, filters: TaskFilters = {}): Observable<Task[]> {
    return this.http.get<Task[]>(this.tasksUrl(workspaceId, projectId), {
      params: this.toParams(filters),
    });
  }

  getTask(workspaceId: string, projectId: string, taskId: string): Observable<Task> {
    return this.http.get<Task>(`${this.tasksUrl(workspaceId, projectId)}/${taskId}`);
  }

  createTask(workspaceId: string, projectId: string, payload: CreateTaskRequest): Observable<Task> {
    return this.http.post<Task>(this.tasksUrl(workspaceId, projectId), payload);
  }

  updateTask(
    workspaceId: string,
    projectId: string,
    taskId: string,
    payload: UpdateTaskRequest,
  ): Observable<Task> {
    return this.http.patch<Task>(`${this.tasksUrl(workspaceId, projectId)}/${taskId}`, payload);
  }

  moveTask(workspaceId: string, projectId: string, taskId: string, payload: MoveTaskRequest): Observable<Task> {
    return this.http.post<Task>(`${this.tasksUrl(workspaceId, projectId)}/${taskId}/move`, payload);
  }

  archiveTask(workspaceId: string, projectId: string, taskId: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${this.tasksUrl(workspaceId, projectId)}/${taskId}`);
  }

  addAssignee(
    workspaceId: string,
    projectId: string,
    taskId: string,
    payload: AssignTaskRequest,
  ): Observable<Task> {
    return this.http.post<Task>(`${this.tasksUrl(workspaceId, projectId)}/${taskId}/assignees`, payload);
  }

  removeAssignee(
    workspaceId: string,
    projectId: string,
    taskId: string,
    userId: string,
  ): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${this.tasksUrl(workspaceId, projectId)}/${taskId}/assignees/${userId}`);
  }

  private tasksUrl(workspaceId: string, projectId: string): string {
    return `${this.workspacesUrl}/${workspaceId}/projects/${projectId}/tasks`;
  }

  private toParams(filters: TaskFilters): HttpParams {
    let params = new HttpParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    });

    return params;
  }
}
