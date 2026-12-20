import { useEffect, useEffectEvent, useRef } from 'react';
import type { Lang } from '@/lib/i18n/lang';

// Cloudflare Turnstile, explicit rendering (developers.cloudflare.com/turnstile/get-started/client-side-rendering).
// Script loads only on the details step. CSP: script-src + frame-src https://challenges.cloudflare.com.

interface TurnstileApi {
  render(el: HTMLElement, opts: Record<string, unknown>): string;
  remove(id: string): void;
}
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SRC;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile missing')));
    script.onerror = () => {
      loading = null;
      reject(new Error('turnstile script failed'));
    };
    document.head.append(script);
  });
  return loading;
}

interface Props {
  siteKey: string;
  lang: Lang;
  onToken: (token: string) => void;
  onError: () => void;
}

export function Turnstile({ siteKey, lang, onToken, onError }: Props) {
  const box = useRef<HTMLDivElement>(null);
  // Effect events: latest callbacks without re-rendering the widget (a re-render issues a new challenge).
  const token = useEffectEvent(onToken);
  const fail = useEffectEvent(onError);

  useEffect(() => {
    let id: string | null = null;
    let live = true;
    loadTurnstile().then(
      (api) => {
        if (!live || !box.current) return;
        id = api.render(box.current, {
          sitekey: siteKey,
          language: lang,
          callback: (t: string) => token(t),
          'expired-callback': () => token(''),
          'error-callback': () => fail(),
        });
      },
      () => fail(),
    );
    return () => {
      live = false;
      if (id) window.turnstile?.remove(id);
    };
  }, [siteKey, lang]);

  return <div ref={box} />;
}
