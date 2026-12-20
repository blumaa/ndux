import type { ReactNode } from 'react';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { ToastProvider } from '@mond-design-system/react';
import { useTranslation } from 'react-i18next';
import { IconRegistry } from '@/components/Icon/Icon';
import '@/lib/i18n/config';

function Toasts({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <ToastProvider regionLabel={t('a11y.notifications')} dismissLabel={t('a11y.dismiss')}>
      {children}
    </ToastProvider>
  );
}

/** `client` is the same instance route loaders prime (router.tsx): one cache for loaders and components. */
export function Provider({ client, children }: { client: QueryClient; children?: ReactNode }) {
  return (
    <IconRegistry>
      <QueryClientProvider client={client}>
        <Toasts>{children}</Toasts>
      </QueryClientProvider>
    </IconRegistry>
  );
}
