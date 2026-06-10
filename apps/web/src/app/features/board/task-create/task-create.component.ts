import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import type { CreateTaskRequest, Sprint, TaskPriority, TaskStatus } from '../../../core/models';

@Component({
  selector: 'tf-task-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './task-create.component.html',
  styleUrl: './task-create.component.css',
})
export class TaskCreateComponent {
  private readonly formBuilder = inject(FormBuilder);

  @Input() statuses: TaskStatus[] = [];
  @Input() sprints: Sprint[] = [];
  @Input() isSaving = false;
  @Output() createTask = new EventEmitter<CreateTaskRequest>();

  readonly priorities: TaskPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
  readonly form = this.formBuilder.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    description: ['', [Validators.maxLength(5000)]],
    statusId: [''],
    sprintId: [''],
    priority: ['MEDIUM' as TaskPriority, [Validators.required]],
    dueDate: [''],
  });

  assignableSprints(): Sprint[] {
    return this.sprints.filter((sprint) => sprint.status === 'PLANNED' || sprint.status === 'ACTIVE');
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    this.createTask.emit({
      title: value.title.trim(),
      description: value.description.trim() || undefined,
      statusId: value.statusId || undefined,
      sprintId: value.sprintId || undefined,
      priority: value.priority,
      dueDate: value.dueDate ? new Date(value.dueDate).toISOString() : undefined,
    });
  }

  reset(): void {
    this.form.reset({ title: '', description: '', statusId: '', sprintId: '', priority: 'MEDIUM', dueDate: '' });
  }
}
