// Photos are resized in the browser before upload: a phone photo of 4-8 MB becomes ~150-300 KB,
// which uploads fast on mobile data and keeps the database small. Proof of presence does not need 12 MP.
export const MAX_SIDE = 1280;
export const JPEG_QUALITY = 0.82;

export async function shrinkImage(file: Blob, maxSide = MAX_SIDE, quality = JPEG_QUALITY): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', quality));
  if (!blob) throw new Error('Could not process this image');
  return new File([blob], `photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
}
