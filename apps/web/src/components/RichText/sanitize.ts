import DOMPurify from 'dompurify';

// Admin-authored HTML (Tiptap output + seed). Sanitize anyway: defense in depth behind CSP (OWASP XSS guide).
// Internal links `/x` gain the language prefix; external links open in a new tab, no opener.
const EXTERNAL = /^(https?:)?\/\//i;

export function prepareHtml(html: string, lang: string): string {
  const fragment = DOMPurify.sanitize(html, { RETURN_DOM_FRAGMENT: true });
  // DOMPurify returns null when no DOM is available. Fail closed: render nothing.
  if (!fragment) return '';
  fragment.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href') ?? '';
    if (EXTERNAL.test(href)) {
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    } else if (href.startsWith('/') && !/^\/(en|es)(\/|$)/.test(href)) {
      a.setAttribute('href', `/${lang}${href}`);
    }
  });
  const box = document.createElement('div');
  box.append(fragment);
  return box.innerHTML;
}
