import {
  Body,
  Controller,
  Delete,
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
import { CreateMemberDto } from './dto/create-member.dto';
import { QueryMembersDto } from './dto/query-members.dto';
import { UpdateMemberDto } from './dto/update-member.dto';
import { MembersService } from './members.service';

@ApiTags('Members')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Roles(UserRole.GYM_OWNER, UserRole.GYM_STAFF)
@Controller('members')
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @Post()
  @ApiOperation({ summary: 'Register a new member in the gym' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMemberDto,
  ) {
    const gymId = this.requireGymId(user);
    return this.membersService.create(gymId, user, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List, search, and filter gym members' })
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: QueryMembersDto,
  ) {
    const gymId = this.requireGymId(user);
    return this.membersService.findAll(gymId, query);
  }

  @Get('me/portal')
  @Roles(UserRole.GYM_MEMBER)
  @ApiOperation({ summary: 'Get authenticated member self-service portal data' })
  getMyPortal(@CurrentUser() user: AuthenticatedUser) {
    return this.membersService.getMemberPortal(
      this.requireGymId(user),
      user.userId,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get member profile and membership history' })
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const gymId = this.requireGymId(user);
    return this.membersService.findOne(gymId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update member profile and emergency contact' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMemberDto,
  ) {
    const gymId = this.requireGymId(user);
    return this.membersService.update(gymId, id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.GYM_OWNER)
  @ApiOperation({ summary: 'Deactivate a gym member (Owner only)' })
  deactivate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const gymId = this.requireGymId(user);
    return this.membersService.deactivate(gymId, id);
  }

  private requireGymId(user: AuthenticatedUser): string {
    if (!user.gymId) {
      throw new ForbiddenException('No gym assigned to this account.');
    }
    return user.gymId;
  }
}

