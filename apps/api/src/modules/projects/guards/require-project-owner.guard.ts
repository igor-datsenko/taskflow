import { ForbiddenException } from '@nestjs/common';
import type { ProjectMemberWithProject } from '../projects.repository';
import { isProjectOwnerRole } from './project-permissions.helper';
import { RequireProjectMember } from './require-project-member.guard';

export function RequireProjectOwner(
  membership: ProjectMemberWithProject | null,
): ProjectMemberWithProject {
  const projectMembership = RequireProjectMember(membership);

  if (!isProjectOwnerRole(projectMembership.role)) {
    throw new ForbiddenException('Project owner role required');
  }

  return projectMembership;
}
