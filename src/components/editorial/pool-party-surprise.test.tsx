import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PoolPartySurprise } from './pool-party-surprise';

describe('PoolPartySurprise', () => {
  beforeEach(() => window.sessionStorage.clear());
  afterEach(() => window.sessionStorage.clear());

  it('shows the swimwear message after returning from the lookbook link', () => {
    render(<PoolPartySurprise
      description="A relaxed day by the pool."
      time="1:00 PM – 5:00 PM"
      lookbookUrl="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
    />);

    const link = screen.getByRole('link', { name: 'View lookbook' });
    expect(link).not.toHaveAttribute('target');
    link.addEventListener('click', event => event.preventDefault(), { once: true });
    fireEvent.click(link);
    expect(window.sessionStorage.getItem('pool-party-lookbook-returned')).toBe('yes');

    act(() => window.dispatchEvent(new Event('pageshow')));
    expect(screen.getByRole('status')).toHaveTextContent('Just wear your swimwear DUH');
    expect(screen.queryByRole('link', { name: 'View lookbook' })).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem('pool-party-lookbook-returned')).toBeNull();
  });
});
