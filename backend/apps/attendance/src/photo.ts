import { HttpStatus } from '@nestjs/common';
import { LIMITS, rpcError } from '@app/common';

export interface PhotoInput { base64: string; mimeType: string }
export interface ValidPhoto { mimeType: string; bytes: Buffer }

export const MAX_PHOTO_BYTES = LIMITS.photoBytes;

// Trust the file's first bytes, not the declared type.
const MAGIC: Record<string, (b: Buffer) => boolean> = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) => b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP',
};

/** Decodes and checks an uploaded photo. Throws a 400/413 RPC error when it is not a real image. */
export function validatePhoto(photo: PhotoInput | undefined): ValidPhoto {
  const magic = MAGIC[photo?.mimeType ?? ''];
  if (!magic) throw rpcError(HttpStatus.BAD_REQUEST, 'Photo must be a JPEG, PNG or WebP image');
  const bytes = Buffer.from(photo?.base64 ?? '', 'base64');
  if (!bytes.length) throw rpcError(HttpStatus.BAD_REQUEST, 'Photo is required as proof of work');
  if (bytes.length > MAX_PHOTO_BYTES) throw rpcError(HttpStatus.PAYLOAD_TOO_LARGE, 'Photo must be 5 MB or smaller');
  if (!magic(bytes)) throw rpcError(HttpStatus.BAD_REQUEST, 'File content is not a valid image');
  return { mimeType: photo!.mimeType, bytes };
}
