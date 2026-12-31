import { Injectable, NotFoundException } from '@nestjs/common';
import { GymStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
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
}

