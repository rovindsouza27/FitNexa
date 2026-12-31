import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, SubscriptionStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePlanDto, UpdatePlanDto } from './dto/plan.dto';
import {
  AssignSubscriptionDto,
  FreezeSubscriptionDto,
} from './dto/subscription.dto';

@Injectable()
export class MembershipsService {
  constructor(private readonly prisma: PrismaService) {}

  async createPlan(gymId: string, dto: CreatePlanDto) {
    return this.prisma.membershipPlan.create({
      data: {
        gymId,
        name: dto.name.trim(),
        description: dto.description?.trim(),
        durationType: dto.durationType,
        durationDays: dto.durationDays,
        price: new Prisma.Decimal(dto.price),
        currency: dto.currency?.trim() ?? 'INR',
      },
    });
  }

  async listPlans(gymId: string, activeOnly = false) {
    return this.prisma.membershipPlan.findMany({
      where: {
        gymId,
        ...(activeOnly ? { isActive: true } : {}),
      },
      orderBy: { price: 'asc' },
    });
  }

  async updatePlan(gymId: string, planId: string, dto: UpdatePlanDto) {
    const plan = await this.prisma.membershipPlan.findFirst({
      where: { id: planId, gymId },
    });
    if (!plan) {
      throw new NotFoundException('Membership plan not found in this gym.');
    }

    return this.prisma.membershipPlan.update({
      where: { id: planId },
      data: {
        ...(dto.name ? { name: dto.name.trim() } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description.trim() }
          : {}),
        ...(dto.durationDays ? { durationDays: dto.durationDays } : {}),
        ...(dto.price !== undefined
          ? { price: new Prisma.Decimal(dto.price) }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
  }

  async assignSubscription(gymId: string, dto: AssignSubscriptionDto) {
    const [member, plan] = await Promise.all([
      this.prisma.gymMember.findFirst({
        where: { id: dto.memberId, gymId },
      }),
      this.prisma.membershipPlan.findFirst({
        where: { id: dto.planId, gymId, isActive: true },
      }),
    ]);

    if (!member) {
      throw new NotFoundException('Member not found in this gym.');
    }
    if (!plan) {
      throw new NotFoundException('Active membership plan not found in this gym.');
    }

    const startDate = dto.startDate ? new Date(dto.startDate) : new Date();
    const endDate = this.addDays(startDate, plan.durationDays);

    return this.prisma.memberSubscription.create({
      data: {
        gymId,
        memberId: member.id,
        planId: plan.id,
        startDate,
        endDate,
        status: dto.status ?? SubscriptionStatus.ACTIVE,
        notes: dto.notes?.trim(),
      },
      include: {
        plan: true,
        member: {
          include: {
            user: {
              select: { firstName: true, lastName: true, email: true },
            },
          },
        },
      },
    });
  }

  async listSubscriptions(
    gymId: string,
    filters: { memberId?: string; status?: SubscriptionStatus },
  ) {
    return this.prisma.memberSubscription.findMany({
      where: {
        gymId,
        ...(filters.memberId ? { memberId: filters.memberId } : {}),
        ...(filters.status ? { status: filters.status } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        plan: {
          select: { id: true, name: true, durationDays: true, price: true },
        },
        member: {
          select: {
            id: true,
            memberCode: true,
            user: {
              select: { firstName: true, lastName: true, email: true },
            },
          },
        },
      },
    });
  }

  async renewSubscription(gymId: string, subscriptionId: string) {
    const sub = await this.prisma.memberSubscription.findFirst({
      where: { id: subscriptionId, gymId },
      include: { plan: true },
    });
    if (!sub) {
      throw new NotFoundException('Subscription not found in this gym.');
    }

    const today = new Date();
    const baseDate = sub.endDate > today ? sub.endDate : today;
    const newEndDate = this.addDays(baseDate, sub.plan.durationDays);

    return this.prisma.memberSubscription.update({
      where: { id: sub.id },
      data: {
        endDate: newEndDate,
        status: SubscriptionStatus.ACTIVE,
        frozenAt: null,
        frozenUntil: null,
      },
      include: { plan: true },
    });
  }

  async freezeSubscription(
    gymId: string,
    subscriptionId: string,
    dto: FreezeSubscriptionDto,
  ) {
    const sub = await this.prisma.memberSubscription.findFirst({
      where: { id: subscriptionId, gymId },
    });
    if (!sub) {
      throw new NotFoundException('Subscription not found in this gym.');
    }
    if (sub.status !== SubscriptionStatus.ACTIVE) {
      throw new BadRequestException(
        'Only active subscriptions can be frozen.',
      );
    }

    return this.prisma.memberSubscription.update({
      where: { id: sub.id },
      data: {
        status: SubscriptionStatus.FROZEN,
        frozenAt: new Date(),
        frozenUntil: dto.frozenUntil ? new Date(dto.frozenUntil) : null,
        notes: dto.notes?.trim() ?? sub.notes,
      },
    });
  }

  private addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setUTCDate(result.getUTCDate() + days);
    return result;
  }
}

