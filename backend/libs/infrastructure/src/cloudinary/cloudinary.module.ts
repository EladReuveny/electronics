import { Global, Module } from '@nestjs/common';
import { CLOUDINARY_CLIENT, CloudinaryProvider } from './cloudinary.provider';
import { CloudinaryService } from './cloudinary.service';

@Global()
@Module({
  imports: [],
  providers: [CloudinaryProvider, CloudinaryService],
  exports: [CLOUDINARY_CLIENT, CloudinaryService],
})
export class CloudinaryModule {}
