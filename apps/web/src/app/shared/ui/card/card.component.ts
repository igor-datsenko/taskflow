import { Component, input } from '@angular/core';

@Component({
  selector: 'tf-card',
  standalone: true,
  templateUrl: './card.component.html',
})
export class CardComponent {
  readonly padded = input(true);
}
