import { Button } from '@mond-design-system/react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon/Icon';
import styles from './StepHeader.module.css';

interface Props {
  step: number;
  total: number;
  title: string;
  onBack?: () => void;
}

/** "Step n of 4" + heading. Focus moves to the heading on step change so screen readers hear where they are. */
export function StepHeader({ step, total, title, onBack }: Props) {
  const { t } = useTranslation();
  const ref = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ref.current?.focus();
  }, [step]);
  return (
    <div className={styles.header}>
      {onBack && (
        <Button variant="ghost" size="sm" iconLeft={<Icon name="chevron-left" />} onClick={onBack}>
          {t('booking.back')}
        </Button>
      )}
      <p className={styles.count}>{t('booking.stepOf', { step, total })}</p>
      <h2 ref={ref} tabIndex={-1} className={styles.title}>
        {title}
      </h2>
    </div>
  );
}
