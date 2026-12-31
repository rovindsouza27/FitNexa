import { Injectable, NotFoundException } from '@nestjs/common';
import { MemberStatus, NotificationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNotificationDto } from './dto/notification.dto';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForUser(userId: string) {
    const [items, unreadCount] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.notification.count({
        where: { userId, isRead: false },
      }),
    ]);

    return { items, unreadCount };
  }

  async sendToGym(gymId: string, dto: CreateNotificationDto) {
    const type = dto.type ?? NotificationType.SYSTEM;

    if (dto.userId) {
      const member = await this.prisma.gymMember.findUnique({
        where: { gymId_userId: { gymId, userId: dto.userId } },
      });
      if (!member) {
        throw new NotFoundException('Target user is not a member of this gym.');
      }

      const created = await this.prisma.notification.create({
        data: {
          gymId,
          userId: dto.userId,
          title: dto.title.trim(),
          body: dto.body.trim(),
          type,
        },
      });
      return { sentCount: 1, notification: created };
    }

    const activeMembers = await this.prisma.gymMember.findMany({
      where: { gymId, status: MemberStatus.ACTIVE },
      select: { userId: true },
    });

    if (activeMembers.length === 0) {
      return { sentCount: 0 };
    }

    await this.prisma.notification.createMany({
      data: activeMembers.map((m) => ({
        gymId,
        userId: m.userId,
        title: dto.title.trim(),
        body: dto.body.trim(),
        type,
      })),
    });

    return { sentCount: activeMembers.length };
  }

  async markAsRead(userId: string, notificationId: string) {
    const existing = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });
    if (!existing) {
      throw new NotFoundException('Notification not found.');
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true, readAt: new Date() },
    });
  }
}

