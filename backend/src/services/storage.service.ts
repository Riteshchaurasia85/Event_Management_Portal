import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { cloudinary } from '../config/cloudinary';
import { env } from '../config/env';

export interface UploadResult {
  url: string;
  provider: 'cloudinary' | 'local_fallback';
  publicId?: string;
}

const LOCAL_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');

export async function uploadMediaFile(
  file: Express.Multer.File,
  folder = 'eventflow'
): Promise<UploadResult> {
  if (env.isCloudinaryConfigured) {
    const result = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'auto',
        },
        (error, uploaded) => {
          if (error || !uploaded) {
            reject(error || new Error('Cloudinary upload failed'));
            return;
          }
          resolve({
            secure_url: uploaded.secure_url,
            public_id: uploaded.public_id,
          });
        }
      );
      stream.end(file.buffer);
    });

    return {
      url: result.secure_url,
      provider: 'cloudinary',
      publicId: result.public_id,
    };
  }

  // Safe local fallback when Cloudinary credentials are awaiting configuration
  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  const ext = path.extname(file.originalname) || '.png';
  const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext.replace(/[^a-zA-Z0-9.]/g, '')}`;
  const destination = path.join(LOCAL_UPLOAD_DIR, safeName);
  await fs.writeFile(destination, file.buffer);

  return {
    url: `/uploads/${safeName}`,
    provider: 'local_fallback',
  };
}
