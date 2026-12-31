import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class UploadSignatureDto {
  @ApiProperty({ enum: ['avatars', 'gym-logos'] })
  @IsIn(['avatars', 'gym-logos'])
  folder: 'avatars' | 'gym-logos';
}

