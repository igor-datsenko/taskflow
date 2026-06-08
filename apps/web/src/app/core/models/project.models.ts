export type ProjectRole = 'OWNER' | 'EDITOR' | 'VIEWER';

export interface ProjectSummary {
  id: string;
  name: string;
  key: string;
  description: string | null;
  currentUserRole: ProjectRole;
  membersCount: number;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Project extends ProjectSummary {
  color: string | null;
  icon: string | null;
  workspaceId: string;
  createdById: string;
}

export interface CreatedProject {
  id: string;
  name: string;
  key: string;
  description: string | null;
  role: ProjectRole;
}

export interface ProjectMember {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: ProjectRole;
}

export interface CreateProjectRequest {
  name: string;
  key: string;
  description?: string;
}

export interface UpdateProjectRequest {
  name?: string;
  description?: string;
  color?: string;
  icon?: string;
}

export interface AddProjectMemberRequest {
  userId: string;
  role: ProjectRole;
}

export interface UpdateProjectMemberRequest {
  role: ProjectRole;
}
