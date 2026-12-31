import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { UploadSignatureDto } from './dto/upload-signature.dto';
import { UploadsService } from './uploads.service';

@ApiTags('Uploads')
@ApiBearerAuth()
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('signature')
  @ApiOperation({ summary: 'Generate a signed Cloudinary upload payload' })
  createSignature(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UploadSignatureDto,
  ) {
    return this.uploadsService.createSignature(user, dto.folder);
  }
}

