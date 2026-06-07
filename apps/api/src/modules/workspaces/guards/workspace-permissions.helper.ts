import type { WorkspaceRole } from '@prisma/client';

export function isWorkspaceAdminRole(role: WorkspaceRole): boolean {
  return role === 'OWNER' || role === 'ADMIN';
}

export function isWorkspaceOwnerRole(role: WorkspaceRole): boolean {
  return role === 'OWNER';
}
