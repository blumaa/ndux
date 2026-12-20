import { SegmentedControl } from '@mond-design-system/react';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { AdminPage, QueryView } from '@/components/AdminPage/AdminPage';
import { ButtonLink } from '@/components/ButtonLink/ButtonLink';
import { toWallInput } from '@/lib/date';
import { useBookingZone } from '../api/hooks';
import { AppointmentForm } from '../components/AppointmentForm/AppointmentForm';
import { BlockForm } from '../components/BlockForm/BlockForm';

type Kind = 'appointment' | 'block';

/** Add a booking or block time. `?start=&end=` (ISO) come from a calendar selection. */
export function NewAppointmentPage() {
  const { t } = useTranslation();
  const [search] = useSearchParams();
  const zone = useBookingZone();
  const [kind, setKind] = useState<Kind>('appointment');

  return (
    <AdminPage
      title={t('admin.appt.newTitle')}
      back={
        <ButtonLink to="/admin/appointments" variant="ghost" size="sm" iconLeft={<ArrowLeft aria-hidden="true" size={16} />}>
          {t('admin.resource.appointments')}
        </ButtonLink>
      }
    >
      <SegmentedControl<Kind>
        label={t('admin.appt.kind')}
        options={[
          { value: 'appointment', label: t('admin.appt.kindAppointment') },
          { value: 'block', label: t('admin.appt.kindBlock') },
        ]}
        value={kind}
        onChange={setKind}
      />
      <QueryView query={zone}>
        {(timeZone) => {
          const wall = (key: 'start' | 'end') => {
            const iso = search.get(key);
            return iso && !Number.isNaN(Date.parse(iso)) ? toWallInput(iso, timeZone) : '';
          };
          return kind === 'appointment' ? (
            <AppointmentForm timeZone={timeZone} initialStart={wall('start')} />
          ) : (
            <BlockForm timeZone={timeZone} initialStart={wall('start')} initialEnd={wall('end')} />
          );
        }}
      </QueryView>
    </AdminPage>
  );
}
