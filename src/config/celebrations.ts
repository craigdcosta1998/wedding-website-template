// ABOUTME: User-supplied plans; private celebrations never enter a client-side event catalogue
import 'server-only';
import type { Celebration, CelebrationInterlude } from '@/types/celebrations';

export const CELEBRATIONS: readonly Celebration[] = [
  {
    key: 'roce', day: 1, date: '2027-09-12', title: 'The Roce', displayTitle: 'Roce', venue: 'Villa Mangiacane', venueKind: 'villa',
    localPhotoPreviewId: 'celebration-villa-mangiacane', audience: 'invitation-only',
    displayVenues: [{
      name: 'Villa Mangiacane', kind: 'villa', details: {
        description: 'Catholic tradition, Indian roots, Dubai upbringing, but set in Florence!',
        startTime: '6 PM', endTime: '11 PM',
      },
    }],
  },
  {
    key: 'wedding', day: 3, date: '2027-09-14', title: 'The wedding', displayTitle: 'Wedding Day', venue: 'Villa Corsini',
    displayVenues: [
      { name: 'Santa Maria Novella', kind: 'church', label: 'Ceremony', detailsTitle: 'Wedding Mass', details: { startTime: '3:00 PM', endTime: '4:30 PM' } },
      { name: 'Villa Corsini', kind: 'villa', label: 'Reception', detailsTitle: 'Wedding Reception', details: {
        description: 'Cocktail hour from 7:00 to 8:00 PM\nMain reception from 8:00 to very, very late',
      } },
    ],
    audience: 'all-guests',
  },
  {
    key: 'pool-party', day: 4, date: '2027-09-15', title: 'The pool party', displayTitle: 'Pool Party', venue: 'Villa Mangiacane', venueKind: 'villa',
    localPhotoPreviewId: 'celebration-pool-party', audience: 'invitation-only',
    displayVenues: [{
      name: 'Villa Mangiacane', kind: 'villa', details: {
        description: 'Work off your hangover or take the hair of the dog — no wrong choice! We want a chance to spend a relaxed day and debrief on the previous night with everyone.',
        startTime: '1:00 PM', endTime: '5:00 PM',
        lookbookUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      },
    }],
  },
];

// Display-only schedule copy; interludes are not invitation or RSVP events.
export const CELEBRATION_INTERLUDES: readonly CelebrationInterlude[] = [
  { date: '2027-09-13', title: 'Break', description: 'A day to catch your breath and enjoy Florence' },
];
