import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseBoolPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SubscriptionStatus, UserRole } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { TenantGuard } from '../common/guards/tenant.guard';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { CreatePlanDto, UpdatePlanDto } from './dto/plan.dto';
import {
  AssignSubscriptionDto,
  FreezeSubscriptionDto,
} from './dto/subscription.dto';
import { MembershipsService } from './memberships.service';

@ApiTags('Memberships')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Roles(UserRole.GYM_OWNER, UserRole.GYM_STAFF)
@Controller('memberships')
export class MembershipsController {
  constructor(private readonly membershipsService: MembershipsService) {}

  @Post('plans')
  @Roles(UserRole.GYM_OWNER)
  @ApiOperation({ summary: 'Create a membership plan (Owner only)' })
  createPlan(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePlanDto,
  ) {
    return this.membershipsService.createPlan(this.requireGymId(user), dto);
  }

  @Get('plans')
  @ApiOperation({ summary: 'List membership plans for the gym' })
  listPlans(
    @CurrentUser() user: AuthenticatedUser,
    @Query('activeOnly', new ParseBoolPipe({ optional: true }))
    activeOnly?: boolean,
  ) {
    return this.membershipsService.listPlans(
      this.requireGymId(user),
      activeOnly ?? false,
    );
  }

  @Patch('plans/:planId')
  @Roles(UserRole.GYM_OWNER)
  @ApiOperation({ summary: 'Update a membership plan (Owner only)' })
  updatePlan(
    @CurrentUser() user: AuthenticatedUser,
    @Param('planId', ParseUUIDPipe) planId: string,
    @Body() dto: UpdatePlanDto,
  ) {
    return this.membershipsService.updatePlan(
      this.requireGymId(user),
      planId,
      dto,
    );
  }

  @Post('subscriptions')
  @ApiOperation({ summary: 'Assign a membership plan to a member' })
  assignSubscription(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AssignSubscriptionDto,
  ) {
    return this.membershipsService.assignSubscription(
      this.requireGymId(user),
      dto,
    );
  }

  @Get('subscriptions')
  @ApiOperation({ summary: 'List gym member subscriptions' })
  listSubscriptions(
    @CurrentUser() user: AuthenticatedUser,
    @Query('memberId') memberId?: string,
    @Query('status') status?: SubscriptionStatus,
  ) {
    return this.membershipsService.listSubscriptions(this.requireGymId(user), {
      memberId,
      status,
    });
  }

  @Post('subscriptions/:id/renew')
  @ApiOperation({ summary: 'Renew a member subscription' })
  renewSubscription(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.membershipsService.renewSubscription(this.requireGymId(user), id);
  }

  @Post('subscriptions/:id/freeze')
  @ApiOperation({ summary: 'Freeze an active member subscription' })
  freezeSubscription(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: FreezeSubscriptionDto,
  ) {
    return this.membershipsService.freezeSubscription(
      this.requireGymId(user),
      id,
      dto,
    );
  }

  private requireGymId(user: AuthenticatedUser): string {
    if (!user.gymId) {
      throw new ForbiddenException('No gym assigned to this account.');
    }
    return user.gymId;
  }
}

