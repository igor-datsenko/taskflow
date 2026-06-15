import { CommonModule } from '@angular/common';
import {Component, EventEmitter, input, Input, Output} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import type { Task, TaskStatus } from '../../../core/models';

@Component({
  selector: 'tf-task-card',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './task-card.component.html',
  styleUrl: './task-card.component.css',
})
export class TaskCardComponent {
  @Input({ required: true }) task!: Task;
  @Input({ required: true }) statuses: TaskStatus[] = [];
  @Input({ required: true }) workspaceId = '';
  @Input({ required: true }) projectId = '';
  @Input() canManage = false;
  @Output() moveTask = new EventEmitter<string>();

  get assigneeLabel(): string {
    return this.task.assignees.map((assignee) => this.toInitials(assignee.user.email)).join(' ');
  }

  moveLeft(): void {
    const currentIndex = this.statuses.findIndex((status) => status.id === this.task.status.id);
    const nextStatus = currentIndex > 0 ? this.statuses[currentIndex - 1] : undefined;

    if (nextStatus) this.moveTask.emit(nextStatus.id);
  }

  moveRight(): void {
    const currentIndex = this.statuses.findIndex((status) => status.id === this.task.status.id);
    const nextStatus = currentIndex >= 0 ? this.statuses[currentIndex + 1] : undefined;

    if (nextStatus) this.moveTask.emit(nextStatus.id);
  }

  onStatusChange(statusId: string): void {
    if (statusId && statusId !== this.task.status.id) {
      this.moveTask.emit(statusId);
    }
  }

  private toInitials(email: string): string {
    return email.slice(0, 2).toUpperCase();
  }
}
