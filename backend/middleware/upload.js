import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { config } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { randomToken } from '../utils/security.js';

export const uploadRoot = path.resolve(process.cwd(), config.uploadDir);
fs.mkdirSync(uploadRoot, { recursive: true });

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadRoot),
  // Never trust the client-supplied filename; use a random name and an extension derived from the MIME type.
  filename: (_req, file, cb) => cb(null, `${randomToken(16)}${EXT[file.mimetype] || '.bin'}`),
});

const uploader = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    EXT[file.mimetype] ? cb(null, true) : cb(ApiError.badRequest('Only JPG, PNG or WebP images are allowed')),
});

const isImageSignature = (buf) =>
  (buf[0] === 0xff && buf[1] === 0xd8) || // JPEG
  (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) || // PNG
  (buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP'); // WebP

/** Single image upload with server-side magic-byte verification. Sets req.uploadedUrl. */
export const uploadImage = (field = 'file') => [
  uploader.single(field),
  (req, _res, next) => {
    if (!req.file) return next(ApiError.badRequest('No image file was uploaded'));
    const fd = fs.openSync(req.file.path, 'r');
    const head = Buffer.alloc(12);
    fs.readSync(fd, head, 0, 12, 0);
    fs.closeSync(fd);
    if (!isImageSignature(head)) {
      fs.unlink(req.file.path, () => {});
      return next(ApiError.badRequest('The uploaded file is not a valid image'));
    }
    req.uploadedUrl = `/uploads/${req.file.filename}`;
    next();
  },
];
