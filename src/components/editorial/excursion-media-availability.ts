// ABOUTME: Only expose local preview controls when the corresponding files exist.
import 'server-only';
import { getExcursionMedia } from '@/config/local-excursion-media';
import { resolveLocalMediaFile } from '@/lib/local-media-files';

export async function getAvailableExcursionMedia(ids: readonly string[]) {
  if (process.env.NODE_ENV !== 'development') return new Set<string>();
  const available = await Promise.all(ids.map(async id => {
    const media = getExcursionMedia(id);
    return media && await resolveLocalMediaFile(media.file) ? id : null;
  }));
  return new Set(available.filter((id): id is string => id !== null));
}