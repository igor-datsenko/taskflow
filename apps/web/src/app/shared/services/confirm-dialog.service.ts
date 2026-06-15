import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import type { Observable } from 'rxjs';
import { map } from 'rxjs';
import { ConfirmDialogComponent } from '../ui/confirm-dialog/confirm-dialog.component';
import type { ConfirmDialogData } from '../ui/confirm-dialog/confirm-dialog.component';

@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  private readonly dialog = inject(MatDialog);

  confirm(data: ConfirmDialogData): Observable<boolean> {
    return this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, {
      data,
      width: 'min(92vw, 28rem)',
      autoFocus: 'dialog',
      restoreFocus: true,
    }).afterClosed().pipe(map((confirmed) => confirmed === true));
  }
}
