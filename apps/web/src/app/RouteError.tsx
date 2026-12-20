import { Button, Container, Heading, Link, Stack, Text } from '@mond-design-system/react';
import { useTranslation } from 'react-i18next';
import { isRouteErrorResponse, Link as RouterLink, useRouteError } from 'react-router';
import styles from './RouteError.module.css';

/* Router floor. Two cases only: a URL nothing serves, and everything else.
   Reload heals the common non-bug: a tab holding chunk names from before a deploy. */
export function RouteError() {
  const error = useRouteError();
  const { t, i18n } = useTranslation();

  if (isRouteErrorResponse(error) && error.status === 404) {
    return (
      <Container className={styles.screen}>
        {/* React 19 hoists to <head>. Google: soft-404 pages in an SPA should carry noindex. */}
        <meta name="robots" content="noindex" />
        <title>{t('errors.notFoundTitle')}</title>
        <Stack gap="base" align="center">
          <Heading level={1}>{t('errors.notFoundTitle')}</Heading>
          <Text tone="secondary">{t('errors.notFoundBody')}</Text>
          <Link as={RouterLink} to={`/${i18n.language}`} variant="standalone">
            {t('errors.backHome')}
          </Link>
        </Stack>
      </Container>
    );
  }

  return (
    <Container className={styles.screen}>
      <meta name="robots" content="noindex" />
      <Stack gap="base" align="center">
        <Heading level={1}>{t('errors.genericTitle')}</Heading>
        <Text tone="secondary">{t('errors.genericBody')}</Text>
        <Button onClick={() => window.location.reload()}>{t('errors.reload')}</Button>
      </Stack>
    </Container>
  );
}
