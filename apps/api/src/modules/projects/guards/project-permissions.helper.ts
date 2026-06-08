import type { ProjectRole } from '@prisma/client';

export function isProjectEditorRole(role: ProjectRole): boolean {
  return role === 'OWNER' || role === 'EDITOR';
}

export function isProjectOwnerRole(role: ProjectRole): boolean {
  return role === 'OWNER';
}
