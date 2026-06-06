import { Injectable, NotFoundException } from '@nestjs/common';
import type { User } from '@prisma/client';
import { UserRole } from '@prisma/client';
// UsersRepository is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { UsersRepository } from './users.repository';
import type { UserProfile } from '../auth/types/auth-response.type';

type CreateUserInput = {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
};

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  findById(id: string): Promise<User | null> {
    return this.usersRepository.findById(id);
  }

  findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findByEmail(email);
  }

  createUser(input: CreateUserInput): Promise<User> {
    return this.usersRepository.create({
      email: input.email,
      password: input.password,
      firstName: input.firstName,
      lastName: input.lastName,
      role: UserRole.MEMBER,
    });
  }

  async getProfileById(id: string): Promise<UserProfile> {
    const user = await this.findById(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.toProfile(user);
  }

  toProfile(user: User): UserProfile {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      createdAt: user.createdAt,
    };
  }
}
