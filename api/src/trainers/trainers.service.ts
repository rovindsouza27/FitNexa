import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  AssignMemberDto,
  CreateTrainerDto,
  CreateWorkoutPlanDto,
  UpdateTrainerDto,
} from './dto/trainer.dto';

@Injectable()
export class TrainersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(gymId: string, dto: CreateTrainerDto) {
    return this.prisma.trainer.create({
      data: {
        gymId,
        name: dto.name.trim(),
        email: dto.email?.trim().toLowerCase(),
        phone: dto.phone?.trim(),
        specialization: dto.specialization?.trim(),
        bio: dto.bio?.trim(),
        schedule: dto.schedule as Prisma.InputJsonValue | undefined,
      },
    });
  }

  async findAll(gymId: string) {
    return this.prisma.trainer.findMany({
      where: { gymId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { assignedMembers: true, workoutPlans: true } },
      },
    });
  }

  async update(gymId: string, trainerId: string, dto: UpdateTrainerDto) {
    const trainer = await this.prisma.trainer.findFirst({
      where: { id: trainerId, gymId },
    });
    if (!trainer) {
      throw new NotFoundException('Trainer not found in this gym.');
    }

    return this.prisma.trainer.update({
      where: { id: trainerId },
      data: {
        ...(dto.name ? { name: dto.name.trim() } : {}),
        ...(dto.email !== undefined ? { email: dto.email.trim().toLowerCase() } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone.trim() } : {}),
        ...(dto.specialization !== undefined
          ? { specialization: dto.specialization.trim() }
          : {}),
        ...(dto.bio !== undefined ? { bio: dto.bio.trim() } : {}),
        ...(dto.schedule !== undefined
          ? { schedule: dto.schedule as Prisma.InputJsonValue }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
  }

  async assignMember(gymId: string, trainerId: string, dto: AssignMemberDto) {
    const [trainer, member] = await Promise.all([
      this.prisma.trainer.findFirst({ where: { id: trainerId, gymId } }),
      this.prisma.gymMember.findFirst({ where: { id: dto.memberId, gymId } }),
    ]);
    if (!trainer) {
      throw new NotFoundException('Trainer not found in this gym.');
    }
    if (!member) {
      throw new NotFoundException('Member not found in this gym.');
    }

    return this.prisma.gymMember.update({
      where: { id: member.id },
      data: { assignedTrainerId: trainer.id },
      select: {
        id: true,
        memberCode: true,
        assignedTrainerId: true,
      },
    });
  }

  async createWorkoutPlan(gymId: string, dto: CreateWorkoutPlanDto) {
    const member = await this.prisma.gymMember.findFirst({
      where: { id: dto.memberId, gymId },
    });
    if (!member) {
      throw new NotFoundException('Member not found in this gym.');
    }

    if (dto.trainerId) {
      const trainer = await this.prisma.trainer.findFirst({
        where: { id: dto.trainerId, gymId },
      });
      if (!trainer) {
        throw new NotFoundException('Trainer not found in this gym.');
      }
    }

    return this.prisma.workoutPlan.create({
      data: {
        gymId,
        memberId: member.id,
        trainerId: dto.trainerId,
        title: dto.title.trim(),
        description: dto.description?.trim(),
        exercises: dto.exercises as Prisma.InputJsonValue,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
      },
    });
  }

  async listWorkoutPlans(gymId: string, memberId?: string) {
    return this.prisma.workoutPlan.findMany({
      where: {
        gymId,
        ...(memberId ? { memberId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        trainer: { select: { id: true, name: true } },
        member: {
          select: {
            id: true,
            memberCode: true,
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });
  }
}

