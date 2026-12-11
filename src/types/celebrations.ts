// ABOUTME: Stable event keys keep invitations separate from attendance responses
export type CelebrationKey = 'roce' | 'wedding' | 'pool-party';
export type CelebrationVenueKind = 'greenhouse' | 'church' | 'villa';

export interface CelebrationVenue {
  name: string;
  matchName?: string;
  kind: CelebrationVenueKind;
  label?: string;
  detailsTitle?: string;
  details?: CelebrationVenueDetails;
}

export interface CelebrationVenueDetails {
  description?: string;
  scheduleLines?: readonly CelebrationScheduleLine[];
  arrivalTime?: string;
  startTime?: string;
  endTime?: string;
  departureTime?: string;
  address?: string;
  mapsUrl?: string;
  dressCode?: string;
  directions?: string;
  parking?: string;
  transport?: string;
  lookbookUrl?: string;
  lookbookPending?: boolean;
}

export interface CelebrationScheduleLine {
  segments: readonly { text: string; emphasis?: 'strong' }[];
}

export interface Celebration {
  key: CelebrationKey;
  day: number;
  date: string;
  title: string;
  displayTitle?: string;
  venue: string;
  venueKind?: CelebrationVenueKind;
  displayVenues?: readonly CelebrationVenue[];
  localPhotoPreviewId?: string;
  audience: 'all-guests' | 'invitation-only';
  databaseEventId?: string;
}

export interface CelebrationInterlude {
  date: string;
  title: string;
  description: string;
  localPhotoPreviewId?: string;
}

export interface CelebrationDetails {
  id: string;
  event_date: string;
  event_end_date: string | null;
  description_en: string | null;
  location_name: string;
  location_address: string | null;
  maps_url: string | null;
  dresscode_en: string | null;
  directions_en: string | null;
  parking_en: string | null;
}
