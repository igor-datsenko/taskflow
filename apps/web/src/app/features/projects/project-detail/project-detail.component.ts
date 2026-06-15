import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ProjectsApiService } from '../../../core/api/projects-api.service';
import type { Project } from '../../../core/models';
import { BadgeComponent } from '../../../shared/ui/badge/badge.component';
import { CardComponent } from '../../../shared/ui/card/card.component';
import { ErrorStateComponent } from '../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../shared/ui/loading-state/loading-state.component';
import { PageHeaderComponent } from '../../../shared/ui/page-header/page-header.component';

@Component({
  selector: 'tf-project-detail',
  standalone: true,
  imports: [BadgeComponent, CardComponent, CommonModule, ErrorStateComponent, LoadingStateComponent, PageHeaderComponent, RouterLink],
  templateUrl: './project-detail.component.html',
  styleUrl: './project-detail.component.css',
})
export class ProjectDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly projectsApi = inject(ProjectsApiService);

  workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  projectId = this.route.snapshot.paramMap.get('projectId') ?? '';
  project = signal<Project | null>(null);
  isLoading = signal(false);
  errorMessage = signal('');

  ngOnInit(): void {
    this.loadProject();
  }

  loadProject(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.projectsApi.getProject(this.workspaceId, this.projectId).subscribe({
      next: (project) => {
        this.project.set(project);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error));
        this.isLoading.set(false);
      },
    });
  }

  private toErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 403) {
      return 'You do not have access to this project.';
    }

    if (error instanceof HttpErrorResponse && error.status === 404) {
      return 'Project not found.';
    }

    return 'Failed to load project. Try again in a moment.';
  }
}
