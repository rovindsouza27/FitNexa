import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { GymStatus, Prisma, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { CreateStaffDto, UpdateStaffDto } from './dto/staff.dto';
import { UpdateGymDto } from './dto/update-gym.dto';

@Injectable()
export class GymsService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(gymId: string) {
    const gym = await this.prisma.gym.findUnique({
      where: { id: gymId },
      include: {
        owner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        _count: {
          select: { members: true, staff: true, membershipPlans: true },
        },
      },
    });

    if (!gym) {
      throw new NotFoundException('Gym not found.');
    }

    return gym;
  }

  async updateGym(gymId: string, dto: UpdateGymDto) {
    await this.findById(gymId);
    return this.prisma.gym.update({
      where: { id: gymId },
      data: {
        ...dto,
        email: dto.email?.trim().toLowerCase(),
        operatingHours: dto.operatingHours as Prisma.InputJsonValue | undefined,
      },
    });
  }

  async findAllForAdmin(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.gym.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          owner: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
          _count: { select: { members: true, staff: true } },
        },
      }),
      this.prisma.gym.count(),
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

  async updateStatus(gymId: string, status: GymStatus) {
    await this.findById(gymId);
    return this.prisma.gym.update({
      where: { id: gymId },
      data: { status },
    });
  }

  async getAdminStats() {
    const [totalGyms, activeGyms, suspendedGyms, totalMembers, totalUsers] =
      await this.prisma.$transaction([
        this.prisma.gym.count(),
        this.prisma.gym.count({ where: { status: GymStatus.ACTIVE } }),
        this.prisma.gym.count({ where: { status: GymStatus.SUSPENDED } }),
        this.prisma.gymMember.count(),
        this.prisma.user.count(),
      ]);

    return { totalGyms, activeGyms, suspendedGyms, totalMembers, totalUsers };
  }

  async addStaff(gymId: string, dto: CreateStaffDto) {
    const email = dto.email.trim().toLowerCase();

    return this.prisma.$transaction(async (tx) => {
      let user = await tx.user.findUnique({ where: { email } });
      if (user) {
        const existingStaff = await tx.gymStaff.findUnique({
          where: { gymId_userId: { gymId, userId: user.id } },
        });
        if (existingStaff) {
          throw new ConflictException(
            'This user is already a staff member of this gym.',
          );
        }
      } else {
        const passwordHash = await bcrypt.hash(dto.password, 10);
        user = await tx.user.create({
          data: {
            email,
            passwordHash,
            firstName: dto.firstName.trim(),
            lastName: dto.lastName.trim(),
            phone: dto.phone?.trim(),
            role: UserRole.GYM_STAFF,
          },
        });
      }

      return tx.gymStaff.create({
        data: {
          gymId,
          userId: user.id,
          position: dto.position?.trim(),
          canRegisterMembers: dto.canRegisterMembers ?? true,
          canRecordPayments: dto.canRecordPayments ?? true,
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

  async listStaff(gymId: string) {
    return this.prisma.gymStaff.findMany({
      where: { gymId },
      orderBy: { createdAt: 'desc' },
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
  }

  async updateStaff(gymId: string, staffId: string, dto: UpdateStaffDto) {
    const staff = await this.prisma.gymStaff.findFirst({
      where: { id: staffId, gymId },
    });
    if (!staff) {
      throw new NotFoundException('Staff member not found in this gym.');
    }

    return this.prisma.gymStaff.update({
      where: { id: staffId },
      data: {
        ...(dto.position !== undefined ? { position: dto.position.trim() } : {}),
        ...(dto.canRegisterMembers !== undefined
          ? { canRegisterMembers: dto.canRegisterMembers }
          : {}),
        ...(dto.canRecordPayments !== undefined
          ? { canRecordPayments: dto.canRecordPayments }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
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
  }
}

