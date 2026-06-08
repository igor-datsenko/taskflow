import { ForbiddenException } from '@nestjs/common';
import type { ProjectMemberWithProject } from '../projects.repository';
import { isProjectEditorRole } from './project-permissions.helper';
import { RequireProjectMember } from './require-project-member.guard';

export function RequireProjectEditor(
  membership: ProjectMemberWithProject | null,
): ProjectMemberWithProject {
  const projectMembership = RequireProjectMember(membership);

  if (!isProjectEditorRole(projectMembership.role)) {
    throw new ForbiddenException('Project editor role required');
  }

  return projectMembership;
}
