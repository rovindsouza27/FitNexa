import { Injectable } from '@nestjs/common';
import { MemberStatus, PaymentStatus, SubscriptionStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(gymId: string) {
    const now = new Date();
    const monthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
    );
    const todayUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const sevenDaysLater = new Date(todayUtc);
    sevenDaysLater.setUTCDate(sevenDaysLater.getUTCDate() + 7);
    const sevenDaysAgo = new Date(todayUtc);
    sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 6);

    const [
      totalMembers,
      activeMembers,
      newMembersThisMonth,
      monthlyRevenueAgg,
      paymentByMethod,
      expiringSubscriptions,
      recentAttendanceCount,
    ] = await this.prisma.$transaction([
      this.prisma.gymMember.count({ where: { gymId } }),
      this.prisma.gymMember.count({
        where: { gymId, status: MemberStatus.ACTIVE },
      }),
      this.prisma.gymMember.count({
        where: { gymId, joinedAt: { gte: monthStart } },
      }),
      this.prisma.payment.aggregate({
        where: {
          gymId,
          status: PaymentStatus.COMPLETED,
          paidAt: { gte: monthStart },
        },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.payment.groupBy({
        by: ['method'],
        where: { gymId, status: PaymentStatus.COMPLETED },
        _sum: { amount: true },
        _count: { _all: true },
        orderBy: { method: 'asc' },
      }),
      this.prisma.memberSubscription.findMany({
        where: {
          gymId,
          status: SubscriptionStatus.ACTIVE,
          endDate: { gte: todayUtc, lte: sevenDaysLater },
        },
        orderBy: { endDate: 'asc' },
        take: 10,
        include: {
          plan: { select: { name: true } },
          member: {
            select: {
              id: true,
              memberCode: true,
              user: { select: { firstName: true, lastName: true } },
            },
          },
        },
      }),
      this.prisma.attendance.count({
        where: { gymId, checkInDate: { gte: sevenDaysAgo } },
      }),
    ]);

    return {
      members: {
        total: totalMembers,
        active: activeMembers,
        newThisMonth: newMembersThisMonth,
      },
      revenue: {
        monthlyTotal: Number(monthlyRevenueAgg._sum.amount ?? 0),
        monthlyCount: monthlyRevenueAgg._count,
        byMethod: paymentByMethod.map((row) => ({
          method: row.method,
          total: Number(row._sum?.amount ?? 0),
          count:
            typeof row._count === 'object' && row._count !== null
              ? row._count._all
              : 0,
        })),
      },
      attendance: {
        last7DaysTotal: recentAttendanceCount,
      },
      expiringSubscriptions,
    };
  }
}

