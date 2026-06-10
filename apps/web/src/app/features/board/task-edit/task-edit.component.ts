import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import type { OnChanges, SimpleChanges } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Sprint, Task, TaskPriority, TaskStatus, UpdateTaskRequest } from '../../../core/models';

@Component({
  selector: 'tf-task-edit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './task-edit.component.html',
  styleUrl: './task-edit.component.css',
})
export class TaskEditComponent implements OnChanges {
  private readonly formBuilder = inject(FormBuilder);

  @Input() task: Task | null = null;
  @Input() statuses: TaskStatus[] = [];
  @Input() sprints: Sprint[] = [];
  @Input() isSaving = false;
  @Output() saveTask = new EventEmitter<UpdateTaskRequest>();
  @Output() cancelEdit = new EventEmitter<void>();

  readonly priorities: TaskPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
  readonly form = this.formBuilder.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    description: ['', [Validators.maxLength(5000)]],
    statusId: ['', [Validators.required]],
    sprintId: [''],
    priority: ['MEDIUM' as TaskPriority, [Validators.required]],
    dueDate: [''],
  });

  assignableSprints(): Sprint[] {
    const taskSprint = this.task?.sprint;
    const sprints = this.sprints.filter((sprint) => sprint.status === 'PLANNED' || sprint.status === 'ACTIVE');

    if (taskSprint && !sprints.some((sprint) => sprint.id === taskSprint.id)) {
      return [...sprints, {
        id: taskSprint.id,
        projectId: this.task?.projectId ?? '',
        name: taskSprint.name,
        goal: null,
        status: taskSprint.status,
        startDate: null,
        endDate: null,
        completedAt: null,
        createdById: '',
        createdAt: '',
        updatedAt: '',
      }];
    }

    return sprints;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['task']) {
      this.patchForm();
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    this.saveTask.emit({
      title: value.title.trim(),
      description: value.description.trim(),
      statusId: value.statusId,
      sprintId: value.sprintId || null,
      priority: value.priority,
      dueDate: value.dueDate ? new Date(value.dueDate).toISOString() : undefined,
    });
  }

  private patchForm(): void {
    const task = this.task;

    if (!task) return;

    this.form.patchValue({
      title: task.title,
      description: task.description ?? '',
      statusId: task.status.id,
      sprintId: task.sprint?.id ?? '',
      priority: task.priority,
      dueDate: task.dueDate ? this.toDateTimeLocal(task.dueDate) : '',
    });
  }

  private toDateTimeLocal(value: string): string {
    const date = new Date(value);
    const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);

    return offsetDate.toISOString().slice(0, 16);
  }
}
