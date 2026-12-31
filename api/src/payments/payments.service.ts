import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  PaymentMethod,
  PaymentStatus,
  Prisma,
  SubscriptionStatus,
  UserRole,
} from '@prisma/client';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreatePaymentDto,
  MemberSubmitUpiDto,
  RefundPaymentDto,
} from './dto/payment.dto';

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(gymId: string, actor: AuthenticatedUser, dto: CreatePaymentDto) {
    if (actor.role === UserRole.GYM_STAFF) {
      const staff = await this.prisma.gymStaff.findUnique({
        where: { gymId_userId: { gymId, userId: actor.userId } },
        select: { canRecordPayments: true, isActive: true },
      });
      if (!staff || !staff.isActive || !staff.canRecordPayments) {
        throw new ForbiddenException(
          'Staff member does not have permission to record payments.',
        );
      }
    }

    const member = await this.prisma.gymMember.findFirst({
      where: { id: dto.memberId, gymId },
      select: { id: true },
    });
    if (!member) {
      throw new NotFoundException('Member not found in this gym.');
    }

    if (dto.subscriptionId) {
      const sub = await this.prisma.memberSubscription.findFirst({
        where: { id: dto.subscriptionId, gymId, memberId: member.id },
        select: { id: true },
      });
      if (!sub) {
        throw new NotFoundException(
          'Subscription not found for this member in this gym.',
        );
      }
    }

    const status = dto.status ?? PaymentStatus.COMPLETED;
    const isCompleted = status === PaymentStatus.COMPLETED;
    const receiptNumber = isCompleted ? this.generateReceiptNumber() : null;

    return this.prisma.payment.create({
      data: {
        gymId,
        memberId: member.id,
        subscriptionId: dto.subscriptionId,
        amount: new Prisma.Decimal(dto.amount),
        method: dto.method,
        status,
        transactionRef: dto.transactionRef?.trim(),
        receiptNumber,
        paidAt: isCompleted ? new Date() : null,
        recordedById: actor.userId,
        notes: dto.notes?.trim(),
      },
      include: {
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

  async list(
    gymId: string,
    filters: {
      status?: PaymentStatus;
      method?: PaymentMethod;
      memberId?: string;
      page?: number;
      limit?: number;
    },
  ) {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.PaymentWhereInput = {
      gymId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.method ? { method: filters.method } : {}),
      ...(filters.memberId ? { memberId: filters.memberId } : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.payment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          member: {
            select: {
              id: true,
              memberCode: true,
              user: { select: { firstName: true, lastName: true } },
            },
          },
        },
      }),
      this.prisma.payment.count({ where }),
    ]);

    return {
      items,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getSummary(gymId: string) {
    const now = new Date();
    const monthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
    );

    const [monthlyAgg, pendingAgg] = await this.prisma.$transaction([
      this.prisma.payment.aggregate({
        where: {
          gymId,
          status: PaymentStatus.COMPLETED,
          paidAt: { gte: monthStart },
        },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.payment.aggregate({
        where: { gymId, status: PaymentStatus.PENDING },
        _sum: { amount: true },
        _count: true,
      }),
    ]);

    return {
      monthlyRevenue: Number(monthlyAgg._sum.amount ?? 0),
      monthlyPaymentsCount: monthlyAgg._count,
      pendingAmount: Number(pendingAgg._sum.amount ?? 0),
      pendingCount: pendingAgg._count,
    };
  }

  async refund(gymId: string, paymentId: string, dto: RefundPaymentDto) {
    const payment = await this.prisma.payment.findFirst({
      where: { id: paymentId, gymId },
    });
    if (!payment) {
      throw new NotFoundException('Payment not found in this gym.');
    }
    if (payment.status !== PaymentStatus.COMPLETED) {
      throw new BadRequestException('Only completed payments can be refunded.');
    }

    const refundAmount = dto.amount
      ? new Prisma.Decimal(dto.amount)
      : payment.amount;

    if (refundAmount.greaterThan(payment.amount)) {
      throw new BadRequestException(
        'Refund amount cannot exceed original payment amount.',
      );
    }

    return this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.REFUNDED,
        refundedAmount: refundAmount,
        refundedAt: new Date(),
        notes: dto.notes?.trim() ?? payment.notes,
      },
    });
  }

  async memberSubmitUpi(
    gymId: string,
    userId: string,
    dto: MemberSubmitUpiDto,
  ) {
    const [member, plan] = await Promise.all([
      this.prisma.gymMember.findUnique({
        where: { gymId_userId: { gymId, userId } },
        select: { id: true },
      }),
      this.prisma.membershipPlan.findFirst({
        where: { id: dto.planId, gymId, isActive: true },
      }),
    ]);

    if (!member) {
      throw new NotFoundException('Member profile not found in this gym.');
    }
    if (!plan) {
      throw new NotFoundException('Active membership plan not found.');
    }

    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setUTCDate(endDate.getUTCDate() + plan.durationDays);

    return this.prisma.$transaction(async (tx) => {
      const subscription = await tx.memberSubscription.create({
        data: {
          gymId,
          memberId: member.id,
          planId: plan.id,
          startDate,
          endDate,
          status: SubscriptionStatus.PENDING,
          notes: 'Awaiting UPI verification',
        },
      });

      return tx.payment.create({
        data: {
          gymId,
          memberId: member.id,
          subscriptionId: subscription.id,
          amount: plan.price,
          currency: plan.currency,
          method: PaymentMethod.UPI,
          status: PaymentStatus.PENDING,
          transactionRef: dto.transactionRef.trim(),
          recordedById: userId,
          notes: dto.notes?.trim() ?? `UPI payment for ${plan.name}`,
        },
      });
    });
  }

  async approvePayment(
    gymId: string,
    paymentId: string,
    actor: AuthenticatedUser,
  ) {
    if (actor.role === UserRole.GYM_STAFF) {
      const staff = await this.prisma.gymStaff.findUnique({
        where: { gymId_userId: { gymId, userId: actor.userId } },
        select: { canRecordPayments: true, isActive: true },
      });
      if (!staff || !staff.isActive || !staff.canRecordPayments) {
        throw new ForbiddenException(
          'Staff member does not have permission to approve payments.',
        );
      }
    }

    const payment = await this.prisma.payment.findFirst({
      where: { id: paymentId, gymId },
      include: {
        subscription: { include: { plan: true } },
      },
    });
    if (!payment) {
      throw new NotFoundException('Payment not found in this gym.');
    }
    if (payment.status !== PaymentStatus.PENDING) {
      throw new BadRequestException('Only pending payments can be approved.');
    }

    const receiptNumber = this.generateReceiptNumber();
    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      if (
        payment.subscription &&
        payment.subscription.status === SubscriptionStatus.PENDING
      ) {
        const endDate = new Date(now);
        endDate.setUTCDate(
          endDate.getUTCDate() + payment.subscription.plan.durationDays,
        );
        await tx.memberSubscription.update({
          where: { id: payment.subscription.id },
          data: {
            status: SubscriptionStatus.ACTIVE,
            startDate: now,
            endDate,
            notes: `Activated via ${receiptNumber}`,
          },
        });
      }

      return tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.COMPLETED,
          receiptNumber,
          paidAt: now,
        },
      });
    });
  }

  private generateReceiptNumber(): string {
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `RCP-${datePart}-${rand}`;
  }
}

