import {
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '@prisma/client';
import { createHash } from 'crypto';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';

@Injectable()
export class UploadsService {
  constructor(private readonly configService: ConfigService) {}

  createSignature(user: AuthenticatedUser, folder: 'avatars' | 'gym-logos') {
    if (folder === 'gym-logos' && user.role !== UserRole.GYM_OWNER) {
      throw new ForbiddenException('Only gym owners can upload gym logos.');
    }

    const cloudName = this.configService.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.configService.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.configService.get<string>('CLOUDINARY_API_SECRET');

    if (!cloudName || !apiKey || !apiSecret) {
      throw new ServiceUnavailableException(
        'Cloudinary is not configured on the server.',
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const fullFolder = `fitcore/${folder}`;
    const toSign = `folder=${fullFolder}&timestamp=${timestamp}${apiSecret}`;
    const signature = createHash('sha1').update(toSign).digest('hex');

    return {
      cloudName,
      apiKey,
      timestamp,
      folder: fullFolder,
      signature,
    };
  }
}

