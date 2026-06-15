import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'tf-topbar',
  standalone: true,
  imports: [MatButtonModule, MatMenuModule, RouterLink],
  templateUrl: './topbar.component.html',
})
export class TopbarComponent {
  readonly title = input('TaskFlow');
  readonly userEmail = input<string | null>(null);
  readonly isLoggingOut = input(false);
  readonly menuRequested = output<void>();
  readonly logoutRequested = output<void>();
}
