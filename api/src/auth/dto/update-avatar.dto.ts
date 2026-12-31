import { ApiProperty } from '@nestjs/swagger';
import { IsUrl } from 'class-validator';

export class UpdateAvatarDto {
  @ApiProperty({ example: 'https://res.cloudinary.com/demo/image/upload/avatar.jpg' })
  @IsUrl()
  avatarUrl: string;
}

