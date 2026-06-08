import { ForbiddenException } from '@nestjs/common';
import type { ProjectMemberWithProject } from '../projects.repository';

export function RequireProjectMember(
  membership: ProjectMemberWithProject | null,
): ProjectMemberWithProject {
  if (!membership) {
    throw new ForbiddenException('Project membership required');
  }

  return membership;
}
