// ABOUTME: Stable event keys keep invitations separate from attendance responses
export type CelebrationKey = 'roce' | 'wedding' | 'pool-party';
export type CelebrationVenueKind = 'greenhouse' | 'church' | 'villa';

export interface CelebrationVenue {
  name: string;
  kind: CelebrationVenueKind;
  label?: string;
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
  audience: 'all-guests' | 'invitation-only';
  databaseEventId?: string;
}

export interface CelebrationInterlude {
  date: string;
  title: string;
  description: string;
}

export interface CelebrationDetails {
  id: string;
  event_date: string;
  event_end_date: string | null;
  description_en: string | null;
  location_address: string;
  maps_url: string | null;
  dresscode_en: string | null;
  directions_en: string | null;
  parking_en: string | null;
}
