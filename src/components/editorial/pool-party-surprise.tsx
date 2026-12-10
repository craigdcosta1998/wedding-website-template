'use client';

import { useEffect, useState } from 'react';
import styles from './celebrations.module.css';

const returnMessage = 'Just wear your swimwear DUH';
const returnFlag = 'pool-party-lookbook-returned';

export function PoolPartySurprise({ description, time, lookbookUrl }: {
  description: string;
  time: string | null;
  lookbookUrl: string;
}) {
  const [returned, setReturned] = useState(false);

  useEffect(() => {
    const readReturnFlag = () => {
      if (window.sessionStorage.getItem(returnFlag) !== 'yes') return;
      window.sessionStorage.removeItem(returnFlag);
      setReturned(true);
    };
    readReturnFlag();
    window.addEventListener('pageshow', readReturnFlag);
    window.addEventListener('popstate', readReturnFlag);
    return () => {
      window.removeEventListener('pageshow', readReturnFlag);
      window.removeEventListener('popstate', readReturnFlag);
    };
  }, []);

  if (returned) return <p className={styles.returnMessage} role="status" aria-live="polite">{returnMessage}</p>;

  return <>
    <p className={styles.detailDescription}>{description}</p>
    {time && <dl className={styles.detailList}><div><dt>Time</dt><dd>{time}</dd></div></dl>}
    <a href={lookbookUrl} onClick={() => window.sessionStorage.setItem(returnFlag, 'yes')} className={styles.lookbookLink}>
      View lookbook <span aria-hidden="true">↗</span>
    </a>
  </>;
}
