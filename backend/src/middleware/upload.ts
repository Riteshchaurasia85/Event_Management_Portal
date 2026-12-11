import multer from 'multer';
import { ApiError } from '../utils/apiError';

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_ATTACHMENT_MIME = new Set([
  ...ALLOWED_IMAGE_MIME,
  'application/pdf',
]);

export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME.has(file.mimetype)) {
      cb(ApiError.badRequest('Only JPEG, PNG, WEBP, or GIF images are allowed'));
      return;
    }
    cb(null, true);
  },
});

export const uploadParticipantAttachment = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_ATTACHMENT_MIME.has(file.mimetype)) {
      cb(ApiError.badRequest('Only images or PDF documents (max 5MB) are allowed'));
      return;
    }
    cb(null, true);
  },
});
