import { Link } from 'react-router-dom';
import { useLocale } from '../i18n';
import { AppShell } from './Layout';

export default function Availability({ kind = 'unavailable' }: { kind?: 'unavailable' | 'empty' | 'missing' }) {
  const { t } = useLocale();
  const titles = { unavailable: t('errors:unavailable'), empty: t('errors:empty'), missing: t('errors:missing') };
  const bodies = { unavailable: t('errors:unavailableBody'), empty: t('errors:emptyBody'), missing: t('errors:missingBody') };
  return <AppShell active="journey"><div className="page-content" role="status">
    <h1>{titles[kind]}</h1><p>{bodies[kind]}</p>
    <Link to="/today">{t('today')}</Link><Link to="/profile">{t('profile')}</Link>
  </div></AppShell>;
}
