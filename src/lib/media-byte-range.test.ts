// ABOUTME: Verify valid and invalid local video byte ranges.
import { describe, expect, it } from 'vitest';
import { parseMediaByteRange } from './media-byte-range';

describe('parseMediaByteRange', () => {
  it('handles closed, open and suffix ranges', () => {
    expect(parseMediaByteRange('bytes=3-9', 20)).toEqual({ start: 3, end: 9 });
    expect(parseMediaByteRange('bytes=3-', 20)).toEqual({ start: 3, end: 19 });
    expect(parseMediaByteRange('bytes=-4', 20)).toEqual({ start: 16, end: 19 });
    expect(parseMediaByteRange('bytes=0-99', 20)).toEqual({ start: 0, end: 19 });
  });
  it.each(['bytes=20-', 'bytes=9-3', 'bytes=-0', 'bytes=0-1,4-5', 'bytes=-', 'junk'])('rejects %s', value => {
    expect(parseMediaByteRange(value, 20)).toBeNull();
  });
});