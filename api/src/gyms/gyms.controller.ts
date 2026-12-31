import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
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
import { CreateStaffDto, UpdateStaffDto } from './dto/staff.dto';
import { UpdateGymStatusDto } from './dto/update-gym-status.dto';
import { UpdateGymDto } from './dto/update-gym.dto';
import { GymsService } from './gyms.service';

@ApiTags('Gyms')
@ApiBearerAuth()
@Controller('gyms')
export class GymsController {
  constructor(private readonly gymsService: GymsService) {}

  @Get('me')
  @Roles(UserRole.GYM_OWNER, UserRole.GYM_STAFF, UserRole.GYM_MEMBER)
  @UseGuards(TenantGuard)
  @ApiOperation({ summary: 'Get the authenticated user current gym' })
  getMyGym(@CurrentUser() user: AuthenticatedUser) {
    if (!user.gymId) {
      throw new ForbiddenException('No gym assigned to this account.');
    }
    return this.gymsService.findById(user.gymId);
  }

  @Patch('me')
  @Roles(UserRole.GYM_OWNER)
  @UseGuards(TenantGuard)
  @ApiOperation({ summary: 'Update own gym profile (Gym Owner only)' })
  updateMyGym(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateGymDto,
  ) {
    if (!user.gymId) {
      throw new ForbiddenException('No gym assigned to this account.');
    }
    return this.gymsService.updateGym(user.gymId, dto);
  }

  @Get('admin/stats')
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Get platform-wide statistics (Platform Admin only)' })
  getAdminStats() {
    return this.gymsService.getAdminStats();
  }

  @Get('staff')
  @Roles(UserRole.GYM_OWNER)
  @UseGuards(TenantGuard)
  @ApiOperation({ summary: 'List gym staff members (Owner only)' })
  listStaff(@CurrentUser() user: AuthenticatedUser) {
    if (!user.gymId) {
      throw new ForbiddenException('No gym assigned to this account.');
    }
    return this.gymsService.listStaff(user.gymId);
  }

  @Post('staff')
  @Roles(UserRole.GYM_OWNER)
  @UseGuards(TenantGuard)
  @ApiOperation({ summary: 'Add a staff member to the gym (Owner only)' })
  addStaff(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateStaffDto,
  ) {
    if (!user.gymId) {
      throw new ForbiddenException('No gym assigned to this account.');
    }
    return this.gymsService.addStaff(user.gymId, dto);
  }

  @Patch('staff/:staffId')
  @Roles(UserRole.GYM_OWNER)
  @UseGuards(TenantGuard)
  @ApiOperation({ summary: 'Update staff permissions or status (Owner only)' })
  updateStaff(
    @CurrentUser() user: AuthenticatedUser,
    @Param('staffId', ParseUUIDPipe) staffId: string,
    @Body() dto: UpdateStaffDto,
  ) {
    if (!user.gymId) {
      throw new ForbiddenException('No gym assigned to this account.');
    }
    return this.gymsService.updateStaff(user.gymId, staffId, dto);
  }

  @Get()
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'List all gyms (Platform Admin only)' })
  listAllGyms(@Query('page') page = 1, @Query('limit') limit = 20) {
    return this.gymsService.findAllForAdmin(Number(page), Number(limit));
  }

  @Get(':gymId')
  @UseGuards(TenantGuard)
  @ApiOperation({ summary: 'Get gym by ID (tenant-isolated)' })
  getGymById(@Param('gymId', ParseUUIDPipe) gymId: string) {
    return this.gymsService.findById(gymId);
  }

  @Patch(':gymId/status')
  @Roles(UserRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Activate or suspend a gym (Platform Admin only)' })
  updateGymStatus(
    @Param('gymId', ParseUUIDPipe) gymId: string,
    @Body() dto: UpdateGymStatusDto,
  ) {
    return this.gymsService.updateStatus(gymId, dto.status);
  }
}
