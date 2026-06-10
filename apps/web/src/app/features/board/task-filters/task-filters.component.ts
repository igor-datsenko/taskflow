import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { AssignableProjectMember, Sprint, TaskFilters, TaskPriority, TaskStatus } from '../../../core/models';

@Component({
  selector: 'tf-task-filters',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './task-filters.component.html',
  styleUrl: './task-filters.component.css',
})
export class TaskFiltersComponent {
  @Input() statuses: TaskStatus[] = [];
  @Input() sprints: Sprint[] = [];
  @Input() assignees: AssignableProjectMember[] = [];
  @Input() filters: TaskFilters = {};
  @Input() showSprintFilter = true;
  @Output() filtersChange = new EventEmitter<TaskFilters>();

  readonly priorities: TaskPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

  update(patch: Partial<TaskFilters>): void {
    this.filtersChange.emit({ ...this.filters, ...patch });
  }

  clear(): void {
    this.filtersChange.emit({});
  }
}
