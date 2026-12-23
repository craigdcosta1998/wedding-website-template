// ABOUTME: Local editorial photographs and an optional, user-initiated sunset clip.
'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Play, X } from 'lucide-react';
import type { Excursion } from '@/config/excursions';
import styles from './excursions.module.css';

const mediaUrl = (id: string) => `/api/local-excursion-media/${id}`;

export function ExcursionMedia({ photos, video }: Pick<Excursion, 'photos' | 'video'>) {
  const [showVideo, setShowVideo] = useState(false);
  const [videoError, setVideoError] = useState(false);

  function toggleVideo() {
    setVideoError(false);
    setShowVideo(current => !current);
  }

  return (
    <div className={styles.media}>
      <div className={[styles.photoGroup, photos.length > 1 ? styles.photoPair : '', photos.length === 3 ? styles.photoTrio : ''].join(' ')}>
        {photos.map(photo => (
          <div className={styles.photoFrame} key={photo.id}>
            <Image src={mediaUrl(photo.id)} alt={photo.alt} fill unoptimized
              sizes="(max-width: 700px) 90vw, 34vw" className={styles.photo} />
            {photo.leaf && <svg className={styles.leaf} viewBox="0 0 64 72" aria-hidden="true" focusable="false">
              <path d="M32 64 C22 59 10 53 8 42 L17 44 C9 35 11 25 16 19 L24 30 C21 19 26 9 32 3 C39 11 43 20 40 30 L49 19 C55 27 54 36 47 44 L56 41 C54 53 42 60 34 64 Z" fill="#74845d" stroke="#526447" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M32 69 V15 M32 48 L19 36 M32 48 L46 35 M32 57 L17 49 M32 57 L48 48" fill="none" stroke="#a0ab83" strokeWidth="1.5" strokeLinecap="round" />
            </svg>}
          </div>
        ))}
      </div>
      {video && <button type="button" className={styles.videoButton} aria-expanded={showVideo} onClick={toggleVideo}>
        {showVideo ? <X size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
        {showVideo ? 'Close video' : 'Play sunset video'}
      </button>}
      {showVideo && video && !videoError && (
        <video className={styles.video} controls playsInline muted autoPlay preload="metadata"
          aria-label={video.label + ' — 3 to 10 seconds'} src={mediaUrl(video.id)}
          onLoadedMetadata={event => { event.currentTarget.currentTime = 3; }}
          onSeeking={event => {
            const element = event.currentTarget;
            if (element.currentTime < 3) element.currentTime = 3;
            if (element.currentTime > 10) element.currentTime = 10;
          }}
          onTimeUpdate={event => {
            const element = event.currentTarget;
            if (element.currentTime >= 10) { element.pause(); element.currentTime = 3; }
          }}
          onError={() => { setVideoError(true); setShowVideo(false); }} />
      )}
      {videoError && <p className={styles.videoError} role="status">The video could not be played. The sunset photograph is shown above.</p>}
    </div>
  );
}
