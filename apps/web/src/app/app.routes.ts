import type { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { defaultRedirectGuard } from './core/guards/default-redirect.guard';
import { invitationAcceptGuard } from './core/guards/invitation-accept.guard';
import { LoginComponent } from './features/auth/login/login.component';
import { RegisterComponent } from './features/auth/register/register.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { InvitationAcceptComponent } from './features/workspaces/invitation-accept/invitation-accept.component';
import { WorkspaceCreateComponent } from './features/workspaces/workspace-create/workspace-create.component';
import { WorkspaceDetailComponent } from './features/workspaces/workspace-detail/workspace-detail.component';
import { WorkspaceInvitationsComponent } from './features/workspaces/workspace-invitations/workspace-invitations.component';
import { WorkspaceListComponent } from './features/workspaces/workspace-list/workspace-list.component';
import { WorkspaceMembersComponent } from './features/workspaces/workspace-members/workspace-members.component';
import { WorkspaceSettingsComponent } from './features/workspaces/workspace-settings/workspace-settings.component';
import { AppShellComponent } from './layout/app-shell/app-shell.component';

export const routes: Routes = [
  {
    path: '',
    component: AppShellComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        canActivate: [defaultRedirectGuard],
        component: LoginComponent,
      },
      {
        path: 'login',
        component: LoginComponent,
      },
      {
        path: 'register',
        component: RegisterComponent,
      },
      {
        path: 'dashboard',
        canActivate: [authGuard],
        component: DashboardComponent,
      },
      {
        path: 'workspaces',
        canActivate: [authGuard],
        component: WorkspaceListComponent,
      },
      {
        path: 'workspaces/new',
        canActivate: [authGuard],
        component: WorkspaceCreateComponent,
      },
      {
        path: 'workspaces/:workspaceId',
        canActivate: [authGuard],
        component: WorkspaceDetailComponent,
      },
      {
        path: 'workspaces/:workspaceId/settings',
        canActivate: [authGuard],
        component: WorkspaceSettingsComponent,
      },
      {
        path: 'workspaces/:workspaceId/members',
        canActivate: [authGuard],
        component: WorkspaceMembersComponent,
      },
      {
        path: 'workspaces/:workspaceId/invitations',
        canActivate: [authGuard],
        component: WorkspaceInvitationsComponent,
      },
      {
        path: 'invitations/accept',
        canActivate: [invitationAcceptGuard],
        component: InvitationAcceptComponent,
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
