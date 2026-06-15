import { Component, input, output } from '@angular/core';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'tf-error-state',
  standalone: true,
  imports: [ButtonComponent],
  templateUrl: './error-state.component.html',
})
export class ErrorStateComponent {
  readonly title = input('Something went wrong');
  readonly message = input.required<string>();
  readonly retryLabel = input('Retry');
  readonly retry = output<void>();
}
