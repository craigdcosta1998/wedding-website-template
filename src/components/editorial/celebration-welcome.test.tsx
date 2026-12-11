// ABOUTME: The celebration welcome sequences the bottle pop and center confetti burst
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CelebrationWelcome } from './celebration-welcome';

describe('CelebrationWelcome', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('vibrates, pops, sprays, then rains center confetti before restoring the cork', () => {
    vi.useFakeTimers();
    render(<CelebrationWelcome />);

    const button = screen.getByRole('button', { name: 'Click to start celebrating early' });
    expect(button.querySelector('svg')).toBeInTheDocument();
    expect(button.childNodes[0]?.textContent).toContain('early');
    expect(button.querySelector('[class*="champagneBottleCork"]')).toBeInTheDocument();
    fireEvent.click(button);
    expect(button.querySelector('[class*="champagneSymbolVibrating"]')).toBeInTheDocument();
    const confetti = document.querySelectorAll('[class*="confettiLayer"] span');
    expect(confetti).toHaveLength(80);
    expect((confetti[0] as HTMLElement).style.left).toBe(`${window.innerWidth / 2}px`);
    expect((confetti[0] as HTMLElement).style.animationDelay).toBe('1550ms');
    expect(new Set(Array.from(confetti).map(piece => (piece as HTMLElement).style.backgroundColor)).size).toBeGreaterThan(1);
    const fallPositions = Array.from(confetti, piece => Number.parseFloat((piece as HTMLElement).style.getPropertyValue('--confetti-fall-x')));
    expect(Math.min(...fallPositions)).toBeLessThan(-window.innerWidth * .4);
    expect(Math.max(...fallPositions)).toBeGreaterThan(window.innerWidth * .4);
    expect(document.querySelectorAll('[class*="champagneJet"]')).toHaveLength(9);
    expect(document.querySelectorAll('[class*="champagneDrop"]')).toHaveLength(7);
    expect(button.querySelector('[class*="champagneBottleCork"]')).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(1500));
    expect(button.querySelector('[class*="champagneBottleCork"]')).not.toBeInTheDocument();
    expect(document.querySelector('[class*="champagneCork"]')).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(2950));
    expect(document.querySelector('[class*="confettiLayer"]')).not.toBeInTheDocument();
    expect(document.querySelector('[class*="champagneLayer"]')).not.toBeInTheDocument();
    expect(button.querySelector('[class*="champagneBottleCork"]')).toBeInTheDocument();
    expect(button.querySelector('[class*="champagneSymbolVibrating"]')).not.toBeInTheDocument();
  });

  it('shows a brief static confirmation instead of animating for reduced-motion users', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    render(<CelebrationWelcome />);

    fireEvent.click(screen.getByRole('button', { name: 'Click to start celebrating early' }));
    expect(screen.getByRole('status')).toHaveTextContent('Celebration started.');
    expect(document.querySelector('[class*="confettiLayer"]')).not.toBeInTheDocument();
    expect(document.querySelector('[class*="champagneLayer"]')).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
