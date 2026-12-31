import { ApiProperty } from '@nestjs/swagger';
import { GymStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateGymStatusDto {
  @ApiProperty({ enum: GymStatus, example: GymStatus.ACTIVE })
  @IsEnum(GymStatus)
  status: GymStatus;
}

