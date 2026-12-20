import { PublicLayout } from '@/layouts/PublicLayout';
import { LangToggle } from '@/components/LangToggle/LangToggle';
import { SiteFooter, SiteHeader } from '@/features/site';

/** Public frame composed: features meet here, never in layouts/. */
export function PublicSite() {
  return <PublicLayout header={<SiteHeader langToggle={<LangToggle />} />} footer={<SiteFooter />} />;
}
