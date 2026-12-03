// ABOUTME: User-supplied plans; private celebrations never enter a client-side event catalogue
import 'server-only';
import type { Celebration, CelebrationInterlude } from '@/types/celebrations';

export const CELEBRATIONS: readonly Celebration[] = [
  { key: 'roce', day: 1, date: '2027-09-12', title: 'The Roce', displayTitle: 'Roce', venue: 'Villa Mangiacane', venueKind: 'villa', audience: 'invitation-only' },
  {
    key: 'wedding', day: 3, date: '2027-09-14', title: 'The wedding', displayTitle: 'Wedding Day', venue: 'Villa Corsini',
    displayVenues: [
      { name: 'Santa Maria Novella', kind: 'church', label: 'Ceremony' },
      { name: 'Villa Corsini', kind: 'villa', label: 'Reception' },
    ],
    audience: 'all-guests',
  },
  { key: 'pool-party', day: 4, date: '2027-09-15', title: 'The pool party', displayTitle: 'Pool Party', venue: 'Villa Mangiacane', venueKind: 'villa', audience: 'invitation-only' },
];

// Display-only schedule copy; interludes are not invitation or RSVP events.
export const CELEBRATION_INTERLUDES: readonly CelebrationInterlude[] = [
  { date: '2027-09-13', title: 'Break', description: 'A day to catch your breath and enjoy Florence' },
];
