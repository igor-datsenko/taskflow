import { CommonModule } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface NavItem {
  label: string;
  route: unknown[] | string;
  exact?: boolean;
}

@Component({
  selector: 'tf-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
})
export class SidebarComponent {
  readonly workspaceId = input<string | null>(null);
  readonly projectId = input<string | null>(null);
  readonly workspaceName = input<string | null>(null);
  readonly projectName = input<string | null>(null);
  readonly closeRequested = output<void>();

  workspaceItems(): NavItem[] {
    const workspaceId = this.workspaceId();

    if (!workspaceId) {
      return [{ label: 'Workspaces', route: '/workspaces', exact: true }];
    }

    return [
      { label: 'Overview', route: ['/workspaces', workspaceId], exact: true },
      { label: 'Projects', route: ['/workspaces', workspaceId, 'projects'] },
      { label: 'Members', route: ['/workspaces', workspaceId, 'members'] },
      { label: 'Settings', route: ['/workspaces', workspaceId, 'settings'] },
    ];
  }

  projectItems(): NavItem[] {
    const workspaceId = this.workspaceId();
    const projectId = this.projectId();

    if (!workspaceId || !projectId) {
      return [];
    }

    return [
      { label: 'Project', route: ['/workspaces', workspaceId, 'projects', projectId], exact: true },
      { label: 'Board', route: ['/workspaces', workspaceId, 'projects', projectId, 'board'] },
      { label: 'Boards', route: ['/workspaces', workspaceId, 'projects', projectId, 'boards'] },
      { label: 'Sprints', route: ['/workspaces', workspaceId, 'projects', projectId, 'sprints'] },
    ];
  }
}
