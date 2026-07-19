import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../../middleware/authenticate.js';
import { sendSuccess } from '../../shared/response.js';
import { AppError } from '../../middleware/error-handler.js';
import { env } from '../../config/env.js';
import {
  uploadFile,
  validateUploadMimeType,
  getAllowedImageTypes,
  getAllowedDocumentTypes,
} from './upload.service.js';

const router = Router();

const memoryStorage = multer.memoryStorage();

function createUploader(maxSizeMb: number) {
  return multer({
    storage: memoryStorage,
    limits: { fileSize: maxSizeMb * 1024 * 1024, files: 1 },
  });
}

const publicUpload = createUploader(env.MAX_PUBLIC_IMAGE_SIZE_MB);
const privateUpload = createUploader(env.MAX_PRIVATE_DOCUMENT_SIZE_MB);

router.post('/public', publicUpload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError(400, 'File is required.', 'FILE_REQUIRED');
    }
    validateUploadMimeType(req.file.mimetype, getAllowedImageTypes());
    const result = await uploadFile(req.file, true);
    sendSuccess(res, result, 'Public file uploaded.', 201);
  } catch (error) {
    next(error);
  }
});

router.post('/private', authenticate, privateUpload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError(400, 'File is required.', 'FILE_REQUIRED');
    }
    validateUploadMimeType(req.file.mimetype, getAllowedDocumentTypes());
    const result = await uploadFile(req.file, false);
    sendSuccess(res, result, 'Private file uploaded.', 201);
  } catch (error) {
    next(error);
  }
});

export default router;
