import { ApiPropertyOptional } from '@nestjs/swagger';
import { CheckInMethod } from '@prisma/client';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

export class CheckInDto {
  @ApiPropertyOptional({ description: 'GymMember UUID' })
  @IsOptional()
  @IsUUID()
  memberId?: string;

  @ApiPropertyOptional({ example: 'FC-R9KLK', description: 'Member code / QR payload' })
  @IsOptional()
  @IsString()
  memberCode?: string;

  @ApiPropertyOptional({ enum: CheckInMethod, default: CheckInMethod.MANUAL })
  @IsOptional()
  @IsEnum(CheckInMethod)
  method?: CheckInMethod;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

