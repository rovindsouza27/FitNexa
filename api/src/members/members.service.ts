import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MemberStatus, Prisma, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMemberDto } from './dto/create-member.dto';
import { QueryMembersDto } from './dto/query-members.dto';
import { UpdateMemberDto } from './dto/update-member.dto';

const BCRYPT_SALT_ROUNDS = 10;

@Injectable()
export class MembersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(gymId: string, actor: AuthenticatedUser, dto: CreateMemberDto) {
    if (actor.role === UserRole.GYM_STAFF) {
      const staff = await this.prisma.gymStaff.findUnique({
        where: { gymId_userId: { gymId, userId: actor.userId } },
        select: { canRegisterMembers: true, isActive: true },
      });
      if (!staff || !staff.isActive || !staff.canRegisterMembers) {
        throw new ForbiddenException(
          'Staff member does not have permission to register members.',
        );
      }
    }

    const email = dto.email.trim().toLowerCase();

    return this.prisma.$transaction(async (tx) => {
      let user = await tx.user.findUnique({ where: { email } });

      if (!user) {
        const rawPassword = dto.password ?? `FitCore@${Date.now().toString(36)}`;
        const passwordHash = await bcrypt.hash(rawPassword, BCRYPT_SALT_ROUNDS);
        user = await tx.user.create({
          data: {
            email,
            passwordHash,
            firstName: dto.firstName.trim(),
            lastName: dto.lastName.trim(),
            phone: dto.phone?.trim(),
            role: UserRole.GYM_MEMBER,
          },
        });
      } else {
        const existingMember = await tx.gymMember.findUnique({
          where: { gymId_userId: { gymId, userId: user.id } },
        });
        if (existingMember) {
          throw new ConflictException(
            'This user is already registered as a member of this gym.',
          );
        }
      }

      const memberCode = `FC-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

      return tx.gymMember.create({
        data: {
          gymId,
          userId: user.id,
          memberCode,
          dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
          gender: dto.gender,
          address: dto.address?.trim(),
          emergencyContactName: dto.emergencyContactName?.trim(),
          emergencyContactPhone: dto.emergencyContactPhone?.trim(),
          emergencyContactRelation: dto.emergencyContactRelation?.trim(),
          status: MemberStatus.ACTIVE,
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
              avatarUrl: true,
            },
          },
        },
      });
    });
  }

  async findAll(gymId: string, query: QueryMembersDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.GymMemberWhereInput = {
      gymId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.q
        ? {
            OR: [
              { memberCode: { contains: query.q, mode: 'insensitive' } },
              {
                user: {
                  OR: [
                    { firstName: { contains: query.q, mode: 'insensitive' } },
                    { lastName: { contains: query.q, mode: 'insensitive' } },
                    { email: { contains: query.q, mode: 'insensitive' } },
                    { phone: { contains: query.q, mode: 'insensitive' } },
                  ],
                },
              },
            ],
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.gymMember.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
              avatarUrl: true,
            },
          },
          subscriptions: {
            orderBy: { endDate: 'desc' },
            take: 1,
            include: { plan: { select: { id: true, name: true } } },
          },
        },
      }),
      this.prisma.gymMember.count({ where }),
    ]);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(gymId: string, memberId: string) {
    const member = await this.prisma.gymMember.findFirst({
      where: { id: memberId, gymId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            avatarUrl: true,
          },
        },
        subscriptions: {
          orderBy: { createdAt: 'desc' },
          include: {
            plan: {
              select: {
                id: true,
                name: true,
                durationType: true,
                durationDays: true,
                price: true,
              },
            },
          },
        },
      },
    });

    if (!member) {
      throw new NotFoundException('Member not found in this gym.');
    }

    return member;
  }

  async update(gymId: string, memberId: string, dto: UpdateMemberDto) {
    const existing = await this.findOne(gymId, memberId);

    return this.prisma.$transaction(async (tx) => {
      if (dto.firstName || dto.lastName || dto.phone !== undefined) {
        await tx.user.update({
          where: { id: existing.userId },
          data: {
            ...(dto.firstName ? { firstName: dto.firstName.trim() } : {}),
            ...(dto.lastName ? { lastName: dto.lastName.trim() } : {}),
            ...(dto.phone !== undefined ? { phone: dto.phone.trim() } : {}),
          },
        });
      }

      return tx.gymMember.update({
        where: { id: memberId },
        data: {
          ...(dto.dateOfBirth
            ? { dateOfBirth: new Date(dto.dateOfBirth) }
            : {}),
          ...(dto.gender ? { gender: dto.gender } : {}),
          ...(dto.address !== undefined ? { address: dto.address.trim() } : {}),
          ...(dto.emergencyContactName !== undefined
            ? { emergencyContactName: dto.emergencyContactName.trim() }
            : {}),
          ...(dto.emergencyContactPhone !== undefined
            ? { emergencyContactPhone: dto.emergencyContactPhone.trim() }
            : {}),
          ...(dto.emergencyContactRelation !== undefined
            ? { emergencyContactRelation: dto.emergencyContactRelation.trim() }
            : {}),
          ...(dto.status ? { status: dto.status } : {}),
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
            },
          },
        },
      });
    });
  }

  async deactivate(gymId: string, memberId: string) {
    await this.findOne(gymId, memberId);
    return this.prisma.gymMember.update({
      where: { id: memberId },
      data: { status: MemberStatus.INACTIVE },
    });
  }

  async getMemberPortal(gymId: string, userId: string) {
    const member = await this.prisma.gymMember.findUnique({
      where: { gymId_userId: { gymId, userId } },
      include: {
        gym: {
          select: {
            id: true,
            name: true,
            slug: true,
            city: true,
            phone: true,
            upiId: true,
            upiDisplayName: true,
            membershipPlans: {
              where: { isActive: true },
              orderBy: { price: 'asc' },
              select: {
                id: true,
                name: true,
                durationType: true,
                durationDays: true,
                price: true,
              },
            },
          },
        },
        assignedTrainer: {
          select: { id: true, name: true, specialization: true, phone: true },
        },
        subscriptions: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: {
            plan: {
              select: { id: true, name: true, durationDays: true, price: true },
            },
          },
        },
        attendances: {
          orderBy: { checkInAt: 'desc' },
          take: 15,
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 15,
        },
        workoutPlans: {
          where: { isActive: true },
          orderBy: { createdAt: 'desc' },
          include: {
            trainer: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!member) {
      throw new NotFoundException('Member profile not found for this gym.');
    }

    return member;
  }
}

