import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { BoardsApiService } from '../../../core/api/boards-api.service';
import { ProjectsApiService } from '../../../core/api/projects-api.service';
import type { Board, Project, UpdateBoardRequest } from '../../../core/models';

@Component({
  selector: 'tf-board-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './board-settings.component.html',
  styleUrl: './board-settings.component.css',
})
export class BoardSettingsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly boardsApi = inject(BoardsApiService);
  private readonly projectsApi = inject(ProjectsApiService);

  readonly workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';
  readonly boardId = this.route.snapshot.paramMap.get('boardId') ?? '';

  project = signal<Project | null>(null);
  board = signal<Board | null>(null);
  isLoading = signal(false);
  isSaving = signal(false);
  isArchiving = signal(false);
  isSettingDefault = signal(false);
  errorMessage = signal('');
  successMessage = signal('');

  canEditBoards = computed(() => {
    const role = this.project()?.currentUserRole;

    return role === 'OWNER' || role === 'EDITOR';
  });
  canOwnBoards = computed(() => this.project()?.currentUserRole === 'OWNER');

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    description: ['', [Validators.maxLength(1000)]],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    forkJoin({
      project: this.projectsApi.getProject(this.workspaceId, this.projectId),
      board: this.boardsApi.getBoard(this.workspaceId, this.projectId, this.boardId),
    }).subscribe({
      next: ({ project, board }) => {
        this.project.set(project);
        this.board.set(board);
        this.form.patchValue({ name: board.name, description: board.description ?? '' });
        if (project.currentUserRole === 'VIEWER') this.form.disable();
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'load board'));
        this.isLoading.set(false);
      },
    });
  }

  submit(): void {
    if (!this.canEditBoards()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const payload: UpdateBoardRequest = {
      name: value.name.trim(),
      description: value.description.trim(),
    };

    this.isSaving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.boardsApi.updateBoard(this.workspaceId, this.projectId, this.boardId, payload).pipe(
      finalize(() => {
        this.isSaving.set(false);
      }),
    ).subscribe({
      next: (board) => {
        this.board.set(board);
        this.successMessage.set('Board settings saved.');
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'update board'));
      },
    });
  }

  setDefault(): void {
    const board = this.board();
    if (!this.canOwnBoards() || !board || board.isDefault || board.isArchived) return;

    this.isSettingDefault.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.boardsApi.setDefaultBoard(this.workspaceId, this.projectId, board.id).pipe(
      finalize(() => {
        this.isSettingDefault.set(false);
      }),
    ).subscribe({
      next: (updatedBoard) => {
        this.board.set(updatedBoard);
        this.successMessage.set('Default board updated.');
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'set default board'));
      },
    });
  }

  archive(): void {
    const board = this.board();
    if (!this.canOwnBoards() || !board || board.isArchived) return;

    this.isArchiving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.boardsApi.archiveBoard(this.workspaceId, this.projectId, board.id).pipe(
      finalize(() => {
        this.isArchiving.set(false);
      }),
    ).subscribe({
      next: () => {
        void this.router.navigate(['/workspaces', this.workspaceId, 'projects', this.projectId, 'boards']);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'archive board'));
      },
    });
  }

  private toErrorMessage(error: unknown, action: string): string {
    if (error instanceof HttpErrorResponse && error.status === 403) return 'You do not have permission to manage this board.';
    if (error instanceof HttpErrorResponse && error.status === 404) return 'Project or board not found.';
    if (error instanceof HttpErrorResponse && error.status === 400) return 'Check the board fields and try again.';
    if (error instanceof HttpErrorResponse && error.status === 409) return 'This board change conflicts with the current project state.';

    return `Failed to ${action}. Try again in a moment.`;
  }
}
