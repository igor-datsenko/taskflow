import type { UserRole } from '@prisma/client';

export type UserProfile = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: UserRole;
  createdAt: Date;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

export type AuthResponse = {
  user: UserProfile;
  tokens: AuthTokens;
};
