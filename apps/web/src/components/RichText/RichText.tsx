import { useMemo, type MouseEvent } from 'react';
import { useNavigate } from 'react-router';
import { useLang } from '@/lib/i18n/useLang';
import { prepareHtml } from './sanitize';
import styles from './RichText.module.css';

interface RichTextProps {
  html: string;
  className?: string;
}

/** Sanitized CMS HTML. Same-site links route client-side (no full reload). */
export function RichText({ html, className }: RichTextProps) {
  const lang = useLang();
  const navigate = useNavigate();
  const clean = useMemo(() => prepareHtml(html, lang), [html, lang]);

  function onClick(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const anchor = (event.target as HTMLElement).closest('a');
    const href = anchor?.getAttribute('href');
    if (!href?.startsWith('/') || anchor?.target) return;
    event.preventDefault();
    void navigate(href);
  }

  return (
    // Click delegation only: anchors inside stay real links, keyboard Enter fires click on them.
    <div className={[styles.prose, className].filter(Boolean).join(' ')} onClick={onClick} dangerouslySetInnerHTML={{ __html: clean }} />
  );
}
