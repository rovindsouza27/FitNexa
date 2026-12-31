import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterGymDto {
  @ApiProperty({ example: 'Rovin' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ example: 'DSouza' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ example: 'owner@ironpulse.in' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'StrongPass123', minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: 'Iron Pulse Fitness' })
  @IsString()
  @IsNotEmpty()
  gymName: string;

  @ApiPropertyOptional({ example: 'contact@ironpulse.in' })
  @IsOptional()
  @IsEmail()
  gymEmail?: string;

  @ApiProperty({ example: '+919876543210' })
  @IsString()
  @IsNotEmpty()
  gymPhone: string;

  @ApiProperty({ example: '12 MG Road, Indiranagar' })
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiProperty({ example: 'Bengaluru' })
  @IsString()
  @IsNotEmpty()
  city: string;

  @ApiProperty({ example: 'Karnataka' })
  @IsString()
  @IsNotEmpty()
  state: string;

  @ApiPropertyOptional({ example: 'India', default: 'India' })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional({ example: '560038' })
  @IsOptional()
  @IsString()
  postalCode?: string;
}

