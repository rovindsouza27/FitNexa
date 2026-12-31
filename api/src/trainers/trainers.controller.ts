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
import {
  AssignMemberDto,
  CreateTrainerDto,
  CreateWorkoutPlanDto,
  UpdateTrainerDto,
} from './dto/trainer.dto';
import { TrainersService } from './trainers.service';

@ApiTags('Trainers')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Roles(UserRole.GYM_OWNER, UserRole.GYM_STAFF)
@Controller('trainers')
export class TrainersController {
  constructor(private readonly trainersService: TrainersService) {}

  @Post()
  @Roles(UserRole.GYM_OWNER)
  @ApiOperation({ summary: 'Add a trainer to the gym (Owner only)' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTrainerDto,
  ) {
    return this.trainersService.create(this.requireGymId(user), dto);
  }

  @Get()
  @ApiOperation({ summary: 'List gym trainers' })
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.trainersService.findAll(this.requireGymId(user));
  }

  @Patch(':id')
  @Roles(UserRole.GYM_OWNER)
  @ApiOperation({ summary: 'Update trainer details and schedule' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTrainerDto,
  ) {
    return this.trainersService.update(this.requireGymId(user), id, dto);
  }

  @Post(':id/assign-member')
  @ApiOperation({ summary: 'Assign a gym member to a trainer' })
  assignMember(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignMemberDto,
  ) {
    return this.trainersService.assignMember(this.requireGymId(user), id, dto);
  }

  @Post('workout-plans')
  @ApiOperation({ summary: 'Create a workout plan for a member' })
  createWorkoutPlan(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateWorkoutPlanDto,
  ) {
    return this.trainersService.createWorkoutPlan(this.requireGymId(user), dto);
  }

  @Get('workout-plans')
  @ApiOperation({ summary: 'List workout plans in the gym' })
  listWorkoutPlans(
    @CurrentUser() user: AuthenticatedUser,
    @Query('memberId') memberId?: string,
  ) {
    return this.trainersService.listWorkoutPlans(
      this.requireGymId(user),
      memberId,
    );
  }

  private requireGymId(user: AuthenticatedUser): string {
    if (!user.gymId) {
      throw new ForbiddenException('No gym assigned to this account.');
    }
    return user.gymId;
  }
}

