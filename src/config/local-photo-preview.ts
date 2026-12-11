// ABOUTME: Fixed local-only photo identifiers; source files never enter public assets

export const LOCAL_PHOTO_PREVIEW = [
  { id: 'portrait-01', file: '20260521_0062_phosart.photography.jpg' },
  { id: 'portrait-02', file: 'IMG_2124.JPG' },
  { id: 'portrait-03', file: 'IMG_2125.JPG' },
  { id: 'portrait-04', file: 'IMG_2126.JPG' },
  { id: 'portrait-05', file: 'IMG_2130.JPG' },
] as const;

export const LOCAL_HERO_PHOTO = { id: 'hero-beach-standing', file: 'beach_proposal_standing.JPG' } as const;

export const LOCAL_CELEBRATION_PHOTOS = [
  { id: 'celebration-villa-mangiacane', file: 'celebrations_page_photos/Villa Mangiacane.avif' },
  { id: 'celebration-pool-party', file: 'celebrations_page_photos/Pool party.avif' },
  { id: 'celebration-break-florence', file: 'celebrations_page_photos/flornece pic.jpg' },
  { id: 'celebration-wedding-villa', file: 'celebrations_page_photos/villa.jfif' },
] as const;

const photoById = new Map<string, string>([
  ...LOCAL_PHOTO_PREVIEW.map((photo) => [photo.id, photo.file] as const),
  [LOCAL_HERO_PHOTO.id, LOCAL_HERO_PHOTO.file],
  ...LOCAL_CELEBRATION_PHOTOS.map((photo) => [photo.id, photo.file] as const),
]);

export function getLocalPhotoFilename(id: string) {
  return photoById.get(id) ?? null;
}

export function getLocalPhotoContentType(id: string) {
  const filename = getLocalPhotoFilename(id);
  if (!filename) return null;
  return filename.toLowerCase().endsWith('.avif') ? 'image/avif' : 'image/jpeg';
}

export function isLoopbackHost(host: string | null) {
  return Boolean(host && /^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i.test(host));
}
