import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { TenantGuard } from '../common/guards/tenant.guard';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { AttendanceService } from './attendance.service';
import { CheckInDto } from './dto/check-in.dto';

@ApiTags('Attendance')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Roles(UserRole.GYM_OWNER, UserRole.GYM_STAFF)
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post('check-in')
  @ApiOperation({ summary: 'Check in a gym member (manual or QR code)' })
  checkIn(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CheckInDto,
  ) {
    return this.attendanceService.checkIn(
      this.requireGymId(user),
      user.userId,
      dto,
    );
  }

  @Get()
  @ApiOperation({ summary: 'List attendance records for the gym' })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('date') date?: string,
    @Query('memberId') memberId?: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.attendanceService.list(this.requireGymId(user), {
      date,
      memberId,
      page: Number(page),
      limit: Number(limit),
    });
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get daily attendance statistics' })
  getStats(@CurrentUser() user: AuthenticatedUser) {
    return this.attendanceService.getDailyStats(this.requireGymId(user));
  }

  private requireGymId(user: AuthenticatedUser): string {
    if (!user.gymId) {
      throw new ForbiddenException('No gym assigned to this account.');
    }
    return user.gymId;
  }
}

