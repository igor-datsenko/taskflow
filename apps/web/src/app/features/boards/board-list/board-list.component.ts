import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { BoardsApiService } from '../../../core/api/boards-api.service';
import { ProjectsApiService } from '../../../core/api/projects-api.service';
import type { Board, Project } from '../../../core/models';

@Component({
  selector: 'tf-board-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './board-list.component.html',
  styleUrl: './board-list.component.css',
})
export class BoardListComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly boardsApi = inject(BoardsApiService);
  private readonly projectsApi = inject(ProjectsApiService);

  readonly workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';

  project = signal<Project | null>(null);
  boards = signal<Board[]>([]);
  isLoading = signal(false);
  busyBoardId = signal<string | null>(null);
  errorMessage = signal('');
  successMessage = signal('');

  canEditBoards = computed(() => {
    const role = this.project()?.currentUserRole;

    return role === 'OWNER' || role === 'EDITOR';
  });
  canOwnBoards = computed(() => this.project()?.currentUserRole === 'OWNER');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    forkJoin({
      project: this.projectsApi.getProject(this.workspaceId, this.projectId),
      boards: this.boardsApi.getBoards(this.workspaceId, this.projectId),
    }).subscribe({
      next: ({ project, boards }) => {
        this.project.set(project);
        this.boards.set(boards);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'load boards'));
        this.isLoading.set(false);
      },
    });
  }

  setDefault(board: Board): void {
    if (!this.canOwnBoards() || board.isDefault || board.isArchived) return;

    this.busyBoardId.set(board.id);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.boardsApi.setDefaultBoard(this.workspaceId, this.projectId, board.id).pipe(
      finalize(() => {
        this.busyBoardId.set(null);
      }),
    ).subscribe({
      next: (updatedBoard) => {
        this.boards.set(this.boards().map((candidate) => ({ ...candidate, isDefault: candidate.id === updatedBoard.id })));
        this.successMessage.set('Default board updated.');
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'set default board'));
      },
    });
  }

  archive(board: Board): void {
    if (!this.canOwnBoards() || board.isArchived) return;

    this.busyBoardId.set(board.id);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.boardsApi.archiveBoard(this.workspaceId, this.projectId, board.id).pipe(
      finalize(() => {
        this.busyBoardId.set(null);
      }),
    ).subscribe({
      next: () => {
        this.boards.set(this.boards().map((candidate) => candidate.id === board.id ? { ...candidate, isArchived: true, isDefault: false } : candidate));
        this.successMessage.set('Board archived.');
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'archive board'));
      },
    });
  }

  private toErrorMessage(error: unknown, action: string): string {
    if (error instanceof HttpErrorResponse && error.status === 403) return 'You do not have permission to manage boards.';
    if (error instanceof HttpErrorResponse && error.status === 404) return 'Project or board not found.';
    if (error instanceof HttpErrorResponse && error.status === 409) return 'This board change conflicts with the current project state.';

    return `Failed to ${action}. Try again in a moment.`;
  }
}
