import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { Board, CreateBoardRequest, UpdateBoardRequest } from '../models';

@Injectable({ providedIn: 'root' })
export class BoardsApiService {
  private readonly http = inject(HttpClient);
  private readonly workspacesUrl = `${environment.apiUrl}/workspaces`;

  getBoards(workspaceId: string, projectId: string): Observable<Board[]> {
    return this.http.get<Board[]>(this.boardsUrl(workspaceId, projectId));
  }

  getBoard(workspaceId: string, projectId: string, boardId: string): Observable<Board> {
    return this.http.get<Board>(`${this.boardsUrl(workspaceId, projectId)}/${boardId}`);
  }

  createBoard(workspaceId: string, projectId: string, payload: CreateBoardRequest): Observable<Board> {
    return this.http.post<Board>(this.boardsUrl(workspaceId, projectId), payload);
  }

  updateBoard(
    workspaceId: string,
    projectId: string,
    boardId: string,
    payload: UpdateBoardRequest,
  ): Observable<Board> {
    return this.http.patch<Board>(`${this.boardsUrl(workspaceId, projectId)}/${boardId}`, payload);
  }

  archiveBoard(workspaceId: string, projectId: string, boardId: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${this.boardsUrl(workspaceId, projectId)}/${boardId}`);
  }

  setDefaultBoard(workspaceId: string, projectId: string, boardId: string): Observable<Board> {
    return this.http.post<Board>(`${this.boardsUrl(workspaceId, projectId)}/${boardId}/set-default`, {});
  }

  private boardsUrl(workspaceId: string, projectId: string): string {
    return `${this.workspacesUrl}/${workspaceId}/projects/${projectId}/boards`;
  }
}
