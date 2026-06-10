import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { BoardsApiService } from '../../../core/api/boards-api.service';
import { ProjectsApiService } from '../../../core/api/projects-api.service';
import type { BoardType, CreateBoardRequest, Project } from '../../../core/models';

@Component({
  selector: 'tf-board-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './board-create.component.html',
  styleUrl: './board-create.component.css',
})
export class BoardCreateComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly boardsApi = inject(BoardsApiService);
  private readonly projectsApi = inject(ProjectsApiService);

  readonly workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';
  readonly boardTypes: BoardType[] = ['KANBAN', 'SCRUM', 'ROADMAP', 'BACKLOG'];

  project = signal<Project | null>(null);
  isLoading = signal(false);
  isSaving = signal(false);
  errorMessage = signal('');
  canCreateBoards = computed(() => {
    const role = this.project()?.currentUserRole;

    return role === 'OWNER' || role === 'EDITOR';
  });

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    description: ['', [Validators.maxLength(1000)]],
    type: ['KANBAN' as BoardType, [Validators.required]],
  });

  ngOnInit(): void {
    this.loadProject();
  }

  loadProject(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.projectsApi.getProject(this.workspaceId, this.projectId).subscribe({
      next: (project) => {
        this.project.set(project);
        if (project.currentUserRole === 'VIEWER') this.form.disable();
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error));
        this.isLoading.set(false);
      },
    });
  }

  submit(): void {
    if (!this.canCreateBoards()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const payload: CreateBoardRequest = {
      name: value.name.trim(),
      description: value.description.trim() || undefined,
      type: value.type,
    };

    this.isSaving.set(true);
    this.errorMessage.set('');

    this.boardsApi.createBoard(this.workspaceId, this.projectId, payload).pipe(
      finalize(() => {
        this.isSaving.set(false);
      }),
    ).subscribe({
      next: () => {
        void this.router.navigate(['/workspaces', this.workspaceId, 'projects', this.projectId, 'boards']);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error));
      },
    });
  }

  private toErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 403) return 'You do not have permission to create boards.';
    if (error instanceof HttpErrorResponse && error.status === 400) return 'Check the board fields and try again.';
    if (error instanceof HttpErrorResponse && error.status === 409) return 'A board with this name already exists.';

    return 'Failed to create board. Try again in a moment.';
  }
}
