// ABOUTME: Serve allowlisted Excursions media to authorized local development browsers only.
import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { NextResponse } from 'next/server';
import { getExcursionMedia } from '@/config/local-excursion-media';
import { isLoopbackHost } from '@/config/local-photo-preview';
import { hasSiteAccess } from '@/lib/household-access';
import { resolveLocalMediaFile } from '@/lib/local-media-files';
import { parseMediaByteRange } from '@/lib/media-byte-range';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const privateHeaders = { 'Cache-Control': 'private, no-store, max-age=0', 'X-Content-Type-Options': 'nosniff', Vary: 'Cookie, Sec-Fetch-Site' };
function notFound() { return new NextResponse(null, { status: 404, headers: privateHeaders }); }

export async function GET(request: Request, { params }: { params: Promise<{ mediaId: string }> }) {
  if (process.env.NODE_ENV !== 'development' || !isLoopbackHost(request.headers.get('host'))) return notFound();
  if (request.headers.get('sec-fetch-site') !== 'same-origin' || !await hasSiteAccess()) return notFound();
  const media = getExcursionMedia((await params).mediaId);
  if (!media) return notFound();
  const local = await resolveLocalMediaFile(media.file);
  if (!local) return notFound();

  const headers = { ...privateHeaders, 'Content-Type': media.type, 'Accept-Ranges': 'bytes' };
  const rangeHeader = request.headers.get('range');
  const range = rangeHeader ? parseMediaByteRange(rangeHeader, local.size) : null;
  if (rangeHeader && !range) return new NextResponse(null, { status: 416, headers: { ...headers, 'Content-Range': `bytes */${local.size}` } });
  const stream = Readable.toWeb(createReadStream(local.file, range ?? undefined)) as ReadableStream<Uint8Array>;
  return new Response(stream, {
    status: range ? 206 : 200,
    headers: {
      ...headers,
      'Content-Length': String(range ? range.end - range.start + 1 : local.size),
      ...(range ? { 'Content-Range': `bytes ${range.start}-${range.end}/${local.size}` } : {}),
    },
  });
}