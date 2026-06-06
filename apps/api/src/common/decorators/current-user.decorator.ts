import type { ExecutionContext } from '@nestjs/common';
import { createParamDecorator } from '@nestjs/common';
import type { CurrentUser } from '../../modules/auth/types/current-user.type';

type AuthenticatedRequest = {
  user?: CurrentUser;
};

export const CurrentUserDecorator = createParamDecorator(
  (
    data: keyof CurrentUser | undefined,
    context: ExecutionContext,
  ): CurrentUser | CurrentUser[keyof CurrentUser] | undefined => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    if (!user || !data) {
      return user;
    }

    return user[data];
  },
);
