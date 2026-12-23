// ABOUTME: Stable local filenames for each Excursions media identifier. Keep personal files out of Git.
import 'server-only';

export const LOCAL_EXCURSION_MEDIA: Readonly<Record<string, { file: string; type: string }>> = {
  'excursion-duomo': { file: 'excursions page/duomo complex.jpg', type: 'image/jpeg' },
  'excursion-accademia': { file: 'excursions page/accademmia gallery.jpg', type: 'image/jpeg' },
  'excursion-buchetta-talia': { file: 'excursions page/la buchetta talia.jpg', type: 'image/jpeg' },
  'excursion-buchetta-hand': { file: 'excursions page/La buchetta hand.jpg', type: 'image/jpeg' },
  'excursion-pasta-making': { file: 'excursions page/pasta_making.jpg', type: 'image/jpeg' },
  'excursion-santo-spirito': { file: 'excursions page/santo_spririto.jpg', type: 'image/jpeg' },
  'excursion-sunset': { file: 'excursions page/sunset florence.jpg', type: 'image/jpeg' },
  'excursion-sunset-video': { file: 'excursions page/sunset florence bubbles.MOV', type: 'video/mp4' },
};

export function getExcursionMedia(id: string) {
  return Object.hasOwn(LOCAL_EXCURSION_MEDIA, id) ? LOCAL_EXCURSION_MEDIA[id] : null;
}