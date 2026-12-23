// ABOUTME: Email markup preserves guest details while escaping untrusted text.
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { RsvpConfirmationEmail } from './rsvp-confirmation';

it('renders a valid preheader and safely escapes guest details', () => {
  const html = renderToStaticMarkup(<RsvpConfirmationEmail householdName="Example" locale="en" guests={[
    { name: '<script>alert(1)</script>', status: 'accepted', dietaryRestrictions: '<img src=x>', eventNames: ['Wedding'] },
    { name: 'Declining Guest', status: 'declined' },
  ]} />);
  const doc = new DOMParser().parseFromString(html, 'text/html');
  expect(doc.documentElement.lang).toBe('en');
  expect(doc.querySelector('body > div')?.textContent).toContain('Your RSVP confirmation');
  expect(doc.querySelectorAll('script, img')).toHaveLength(0);
  expect(doc.body.textContent).toContain('<script>alert(1)</script>');
  expect(doc.body.textContent).toContain('<img src=x>');
  expect(doc.body.textContent).toContain('Declining Guest');
  expect(doc.body.textContent).toContain('Wedding');
});
