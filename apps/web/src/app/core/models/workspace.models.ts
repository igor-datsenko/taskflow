export type WorkspaceRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  currentUserRole: WorkspaceRole;
  membersCount: number;
  projectsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceSummary extends Workspace {}

export interface WorkspaceMember {
  id: string;
  workspaceId: string;
  userId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: WorkspaceRole;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceInvitation {
  id: string;
  workspaceId: string;
  email: string;
  role: WorkspaceRole;
  token: string;
  expiresAt: string;
  acceptedAt: string | null;
  invitedById: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateWorkspaceRequest {
  name: string;
  description?: string;
}

export interface UpdateWorkspaceRequest {
  name?: string;
  description?: string;
}

export interface UpdateWorkspaceMemberRequest {
  role: WorkspaceRole;
}

export interface CreateInvitationRequest {
  email: string;
  role: WorkspaceRole;
}

export interface AcceptInvitationRequest {
  token: string;
}
