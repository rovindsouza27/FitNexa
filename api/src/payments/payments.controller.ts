import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaymentMethod, PaymentStatus, UserRole } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { TenantGuard } from '../common/guards/tenant.guard';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import {
  CreatePaymentDto,
  MemberSubmitUpiDto,
  RefundPaymentDto,
} from './dto/payment.dto';
import { PaymentsService } from './payments.service';

@ApiTags('Payments')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Roles(UserRole.GYM_OWNER, UserRole.GYM_STAFF)
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @ApiOperation({ summary: 'Record a member payment' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePaymentDto,
  ) {
    return this.paymentsService.create(this.requireGymId(user), user, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List gym payments' })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('status') status?: PaymentStatus,
    @Query('method') method?: PaymentMethod,
    @Query('memberId') memberId?: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.paymentsService.list(this.requireGymId(user), {
      status,
      method,
      memberId,
      page: Number(page),
      limit: Number(limit),
    });
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get monthly revenue and pending payments summary' })
  getSummary(@CurrentUser() user: AuthenticatedUser) {
    return this.paymentsService.getSummary(this.requireGymId(user));
  }

  @Post('member-submit')
  @Roles(UserRole.GYM_MEMBER)
  @ApiOperation({ summary: 'Submit a zero-fee UPI payment reference for verification' })
  memberSubmitUpi(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: MemberSubmitUpiDto,
  ) {
    return this.paymentsService.memberSubmitUpi(
      this.requireGymId(user),
      user.userId,
      dto,
    );
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Verify and approve a pending payment (activates subscription)' })
  approve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.paymentsService.approvePayment(
      this.requireGymId(user),
      id,
      user,
    );
  }

  @Post(':id/refund')
  @Roles(UserRole.GYM_OWNER)
  @ApiOperation({ summary: 'Refund a completed payment (Owner only)' })
  refund(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RefundPaymentDto,
  ) {
    return this.paymentsService.refund(this.requireGymId(user), id, dto);
  }

  private requireGymId(user: AuthenticatedUser): string {
    if (!user.gymId) {
      throw new ForbiddenException('No gym assigned to this account.');
    }
    return user.gymId;
  }
}

