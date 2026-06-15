import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';

type BadgeVariant = 'primary' | 'success' | 'warning' | 'danger' | 'neutral';

@Component({
  selector: 'tf-badge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './badge.component.html',
})
export class BadgeComponent {
  readonly variant = input<BadgeVariant>('neutral');
}
