// ABOUTME: Small table-based email elements with inline styles for email-client compatibility.
import type { CSSProperties, ReactNode } from 'react';

type Styled = { children?: ReactNode; style?: CSSProperties };
export function Html({ children, lang = 'en' }: { children: ReactNode; lang?: string }) { return <html lang={lang}>{children}</html>; }
// Email documents require a native head element.
// eslint-disable-next-line @next/next/no-head-element
export function Head() { return <head><meta charSet="utf-8" /></head>; }
export function Preview({ children }: { children: ReactNode }) {
  return <div style={{ display: 'none', maxHeight: 0, overflow: 'hidden', opacity: 0 }}>{children}</div>;
}
export function Body({ children, style }: Styled) { return <body style={style}>{children}</body>; }
export function Container({ children, style }: Styled) {
  return <table role="presentation" width="560" align="center" cellPadding={0} cellSpacing={0} style={{ width: '100%', maxWidth: '560px', margin: '0 auto' }}><tbody><tr><td style={style}>{children}</td></tr></tbody></table>;
}
export function Section({ children, style }: Styled) {
  return <table role="presentation" width="100%" cellPadding={0} cellSpacing={0}><tbody><tr><td style={style}>{children}</td></tr></tbody></table>;
}
export function Heading({ children, style }: Styled) { return <h1 style={style}>{children}</h1>; }
export function Text({ children, style }: Styled) { return <p style={style}>{children}</p>; }
export function Hr({ style }: Pick<Styled, 'style'>) { return <hr style={{ border: 0, borderTop: '1px solid #e6ebf1', ...style }} />; }
