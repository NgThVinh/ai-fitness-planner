import { useEffect, useState } from 'react';
import { isTauri } from '@tauri-apps/api/core';
import { commands, type AuthStatus } from '../bindings';
import { useLocale } from '../i18n';
import { GlassCard, PrimaryButton, SectionHeading } from './Layout';

/** Credentials and OAuth callbacks never pass through this component. */
export default function AccountCard() {
  const { t } = useLocale();
  const [status, setStatus] = useState<AuthStatus>({ state: 'unavailable' });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(!isTauri());

  useEffect(() => {
    if (!isTauri()) return;
    let active = true;
    let loading = false;
    const refresh = async () => {
      if (loading) return;
      loading = true;
      try {
        const next = await commands.authStatus();
        if (active) { setStatus(next); setReady(true); }
      } catch {
        if (active) { setFailed(true); setReady(true); }
      } finally { loading = false; }
    };
    void refresh();
    const onFocus = () => { void refresh(); };
    window.addEventListener('focus', onFocus);
    // A warm browser callback can arrive while the WebView retains focus.
    const timer = status.state === 'pending' ? window.setInterval(onFocus, 2000) : undefined;
    return () => {
      active = false;
      window.removeEventListener('focus', onFocus);
      window.clearInterval(timer);
    };
  }, [status.state, busy]);

  const act = async (kind: 'login' | 'logout') => {
    setBusy(true);
    setFailed(false);
    try {
      if (kind === 'login') await commands.beginSignIn();
      else await commands.signOut();
      setStatus(await commands.authStatus());
    } catch { setFailed(true); }
    finally { setBusy(false); }
  };

  return <section className="section-stack">
    <SectionHeading title={t('profile:account')} />
    <GlassCard>
      <p role="status">{t(`profile:auth_${status.state}`)}</p>
      {status.state !== 'unavailable' && <>
        <p>{t('profile:sessionMemory')}</p>
        <PrimaryButton disabled={busy || !ready} onClick={() => void act(
          status.state === 'signed_in' || status.state === 'pending' ? 'logout' : 'login',
        )}>
          {status.state === 'signed_in' ? t('profile:signOut') : status.state === 'pending' ? t('cancel') : t('profile:signIn')}
        </PrimaryButton>
      </>}
      {failed && <p role="alert">{t('profile:authError')}</p>}
    </GlassCard>
  </section>;
}
