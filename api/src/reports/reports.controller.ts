import {
  Controller,
  ForbiddenException,
  Get,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { TenantGuard } from '../common/guards/tenant.guard';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { ReportsService } from './reports.service';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Roles(UserRole.GYM_OWNER)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Get gym revenue, growth, attendance, and expiry reports' })
  getOverview(@CurrentUser() user: AuthenticatedUser) {
    if (!user.gymId) {
      throw new ForbiddenException('No gym assigned to this account.');
    }
    return this.reportsService.getOverview(user.gymId);
  }
}

