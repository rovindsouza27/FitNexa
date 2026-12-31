import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { GymStatus, MemberStatus, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterGymDto } from './dto/register-gym.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload } from './strategies/jwt.strategy';

const BCRYPT_SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Email is already registered.');
    }

    let gymId: string | null = null;
    if (dto.gymSlug) {
      const gym = await this.prisma.gym.findUnique({
        where: { slug: dto.gymSlug.trim().toLowerCase() },
        select: { id: true, status: true },
      });
      if (!gym || gym.status !== GymStatus.ACTIVE) {
        throw new NotFoundException('Active gym not found for the provided slug.');
      }
      gymId = gym.id;
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);

    const user = await this.prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email,
          passwordHash,
          firstName: dto.firstName.trim(),
          lastName: dto.lastName.trim(),
          phone: dto.phone?.trim(),
          role: UserRole.GYM_MEMBER,
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      });

      if (gymId) {
        const memberCode = `MEM-${Date.now().toString(36).toUpperCase()}`;
        await tx.gymMember.create({
          data: {
            gymId,
            userId: createdUser.id,
            memberCode,
            status: MemberStatus.ACTIVE,
          },
        });
      }

      return createdUser;
    });

    const accessToken = await this.signToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      gymId,
    });

    return { accessToken, user: { ...user, gymId } };
  }

  async registerGym(dto: RegisterGymDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Email is already registered.');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);
    const slug = await this.generateUniqueGymSlug(dto.gymName);

    const result = await this.prisma.$transaction(async (tx) => {
      const owner = await tx.user.create({
        data: {
          email,
          passwordHash,
          firstName: dto.firstName.trim(),
          lastName: dto.lastName.trim(),
          phone: dto.phone?.trim(),
          role: UserRole.GYM_OWNER,
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      });

      const gym = await tx.gym.create({
        data: {
          name: dto.gymName.trim(),
          slug,
          email: (dto.gymEmail ?? dto.email).trim().toLowerCase(),
          phone: dto.gymPhone.trim(),
          address: dto.address.trim(),
          city: dto.city.trim(),
          state: dto.state.trim(),
          country: dto.country?.trim() ?? 'India',
          postalCode: dto.postalCode?.trim(),
          status: GymStatus.ACTIVE,
          ownerId: owner.id,
        },
      });

      return { owner, gym };
    });

    const accessToken = await this.signToken({
      sub: result.owner.id,
      email: result.owner.email,
      role: result.owner.role,
      gymId: result.gym.id,
    });

    return {
      accessToken,
      user: { ...result.owner, gymId: result.gym.id },
      gym: result.gym,
    };
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        ownedGyms: { select: { id: true }, take: 1 },
        staffMemberships: {
          where: { isActive: true },
          select: { gymId: true },
          take: 1,
        },
        memberProfiles: { select: { gymId: true }, take: 1 },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is deactivated.');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const gymId =
      user.role === UserRole.PLATFORM_ADMIN
        ? null
        : (user.ownedGyms[0]?.id ??
          user.staffMemberships[0]?.gymId ??
          user.memberProfiles[0]?.gymId ??
          null);

    const accessToken = await this.signToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      gymId,
    });

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        role: user.role,
        gymId,
      },
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatarUrl: true,
        role: true,
        isActive: true,
        createdAt: true,
        ownedGyms: {
          select: { id: true, name: true, slug: true, status: true },
          take: 1,
        },
        staffMemberships: {
          where: { isActive: true },
          select: {
            gymId: true,
            position: true,
            canRegisterMembers: true,
            canRecordPayments: true,
            gym: { select: { id: true, name: true, slug: true, status: true } },
          },
          take: 1,
        },
        memberProfiles: {
          select: {
            id: true,
            memberCode: true,
            status: true,
            gym: { select: { id: true, name: true, slug: true, status: true } },
          },
          take: 1,
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return user;
  }

  forgotPassword(dto: ForgotPasswordDto) {
    // Always return a generic response to avoid user enumeration.
    return {
      message: `If an account exists for ${dto.email.trim().toLowerCase()}, password reset instructions have been queued.`,
    };
  }

  async updateAvatar(userId: string, avatarUrl: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { avatarUrl },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatarUrl: true,
        role: true,
      },
    });
  }

  private async signToken(payload: JwtPayload): Promise<string> {
    return this.jwtService.signAsync(payload);
  }

  private async generateUniqueGymSlug(gymName: string): Promise<string> {
    const base =
      gymName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'gym';

    const existing = await this.prisma.gym.findUnique({
      where: { slug: base },
      select: { id: true },
    });
    if (!existing) {
      return base;
    }
    const suffix = Math.random().toString(36).slice(2, 6);
    return `${base}-${suffix}`;
  }
}

