import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CheckInMethod, MemberStatus, SubscriptionStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CheckInDto } from './dto/check-in.dto';

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  async checkIn(gymId: string, actorUserId: string, dto: CheckInDto) {
    if (!dto.memberId && !dto.memberCode) {
      throw new BadRequestException(
        'Either memberId or memberCode is required for check-in.',
      );
    }

    const member = await this.prisma.gymMember.findFirst({
      where: {
        gymId,
        ...(dto.memberId
          ? { id: dto.memberId }
          : { memberCode: dto.memberCode?.trim().toUpperCase() }),
      },
      include: {
        user: {
          select: { firstName: true, lastName: true, email: true },
        },
        subscriptions: {
          where: { status: SubscriptionStatus.ACTIVE },
          orderBy: { endDate: 'desc' },
          take: 1,
        },
      },
    });

    if (!member) {
      throw new NotFoundException('Member not found in this gym.');
    }

    if (member.status !== MemberStatus.ACTIVE) {
      throw new ForbiddenException(
        `Member account is ${member.status.toLowerCase()}. Check-in denied.`,
      );
    }

    const todayUtc = this.getUtcDateOnly(new Date());
    const activeSub = member.subscriptions[0];
    if (!activeSub || activeSub.endDate < todayUtc) {
      throw new ForbiddenException(
        'Active membership subscription required for check-in.',
      );
    }

    const existing = await this.prisma.attendance.findUnique({
      where: {
        gymId_memberId_checkInDate: {
          gymId,
          memberId: member.id,
          checkInDate: todayUtc,
        },
      },
    });

    if (existing) {
      throw new ConflictException('Member has already checked in today.');
    }

    return this.prisma.attendance.create({
      data: {
        gymId,
        memberId: member.id,
        checkInDate: todayUtc,
        method: dto.method ?? CheckInMethod.MANUAL,
        checkedInById: actorUserId,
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
    filters: { date?: string; memberId?: string; page?: number; limit?: number },
  ) {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const skip = (page - 1) * limit;

    const where = {
      gymId,
      ...(filters.memberId ? { memberId: filters.memberId } : {}),
      ...(filters.date
        ? { checkInDate: this.getUtcDateOnly(new Date(filters.date)) }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.attendance.findMany({
        where,
        skip,
        take: limit,
        orderBy: { checkInAt: 'desc' },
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
      this.prisma.attendance.count({ where }),
    ]);

    return {
      items,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getDailyStats(gymId: string) {
    const todayUtc = this.getUtcDateOnly(new Date());
    const [todayCount, totalActiveMembers] = await this.prisma.$transaction([
      this.prisma.attendance.count({
        where: { gymId, checkInDate: todayUtc },
      }),
      this.prisma.gymMember.count({
        where: { gymId, status: MemberStatus.ACTIVE },
      }),
    ]);

    return {
      date: todayUtc.toISOString().slice(0, 10),
      todayCheckIns: todayCount,
      totalActiveMembers,
    };
  }

  private getUtcDateOnly(date: Date): Date {
    return new Date(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
    );
  }
}

