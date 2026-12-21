import {
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import {
  v2 as cloudinary,
  UploadApiResponse,
  UploadApiErrorResponse,
} from 'cloudinary';
import { Readable } from 'stream';
import { promises as fs } from 'fs';
import { extname, join } from 'path';
import { UploadService } from '../../domain/services/upload.service.interface';
import { UploadFileEntity } from '../../domain/entities/upload-file.entity';

@Injectable()
export class CloudinaryService implements UploadService {
  private readonly logger = new Logger(CloudinaryService.name);

  private isCloudinaryConfigured(): boolean {
    return Boolean(
      process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
        process.env.CLOUDINARY_API_KEY?.trim() &&
        process.env.CLOUDINARY_API_SECRET?.trim(),
    );
  }

  private async saveLocalFallback(
    file: Express.Multer.File,
  ): Promise<UploadFileEntity> {
    const uploadDir = join(process.cwd(), 'uploads');
    await fs.mkdir(uploadDir, { recursive: true });

    const ext = extname(file.originalname || '') || '.png';
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    const fullPath = join(uploadDir, filename);

    await fs.writeFile(fullPath, file.buffer);

    const port = process.env.PORT ?? 3001;
    const fileUrl = `http://localhost:${port}/uploads/${filename}`;
    const format = ext.replace('.', '').toLowerCase() || 'png';

    return new UploadFileEntity(
      fileUrl,
      fileUrl,
      `local/${filename}`,
      format,
      0,
      0,
      file.size,
      'image',
      file.originalname,
    );
  }

  async uploadImage(
    file: Express.Multer.File,
    folder: string = 'mooncake/products',
  ): Promise<UploadFileEntity> {
    if (!file || !file.buffer) {
      throw new BadRequestException('Tập tin không hợp lệ hoặc rỗng');
    }

    if (!this.isCloudinaryConfigured()) {
      this.logger.warn(
        'Chưa cấu hình Cloudinary -> sử dụng lưu trữ ảnh local (/uploads)',
      );
      return await this.saveLocalFallback(file);
    }

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
        },
        (
          error: UploadApiErrorResponse | undefined,
          result: UploadApiResponse | undefined,
        ) => {
          if (error || !result) {
            this.logger.error('Lỗi upload Cloudinary:', error);
            return reject(
              new BadRequestException(
                error?.message || 'Upload hình ảnh lên Cloudinary thất bại',
              ),
            );
          }

          resolve(
            new UploadFileEntity(
              result.url,
              result.secure_url,
              result.public_id,
              result.format,
              result.width,
              result.height,
              result.bytes,
              result.resource_type,
              file.originalname,
            ),
          );
        },
      );

      Readable.from(file.buffer).pipe(uploadStream);
    });
  }

  async uploadImages(
    files: Express.Multer.File[],
    folder: string = 'mooncake/products',
  ): Promise<UploadFileEntity[]> {
    if (!files || files.length === 0) {
      throw new BadRequestException('Danh sách tập tin không được rỗng');
    }

    return Promise.all(files.map((file) => this.uploadImage(file, folder)));
  }

  async deleteFile(publicId: string): Promise<{ result: string }> {
    if (!publicId || publicId.trim() === '') {
      throw new BadRequestException('publicId không hợp lệ');
    }

    const cleanId = publicId.trim();
    if (cleanId.startsWith('local/')) {
      const filename = cleanId.replace('local/', '');
      const fullPath = join(process.cwd(), 'uploads', filename);
      try {
        await fs.unlink(fullPath);
      } catch {
        // File might not exist
      }
      return { result: 'ok' };
    }

    try {
      const res = await cloudinary.uploader.destroy(cleanId);
      if (res.result !== 'ok' && res.result !== 'not found') {
        throw new BadRequestException(
          `Không thể xóa ảnh trên Cloudinary: ${res.result}`,
        );
      }
      return { result: res.result };
    } catch (error: any) {
      this.logger.error('Lỗi xóa file Cloudinary:', error);
      throw new BadRequestException(
        error?.message || 'Xóa ảnh trên Cloudinary thất bại',
      );
    }
  }
}
