import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

type NotificationKind = 'success' | 'error' | 'warning' | 'info';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly snackBar = inject(MatSnackBar);

  success(message: string): void {
    this.open(message, 'success');
  }

  error(message: string): void {
    this.open(message, 'error');
  }

  warning(message: string): void {
    this.open(message, 'warning');
  }

  info(message: string): void {
    this.open(message, 'info');
  }

  private open(message: string, kind: NotificationKind): void {
    this.snackBar.open(message, 'Dismiss', {
      duration: 4500,
      horizontalPosition: 'right',
      verticalPosition: 'bottom',
      panelClass: [`tf-snackbar-${kind}`],
    });
  }
}
