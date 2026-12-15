import { useEffect, useState } from 'react';
import { createHomeViewModel } from '../models/home';
import type { HomeViewModel } from '../models/home';
import { loadHomeSource } from '../data/homeSource';
import MainPage from './MainPage';

type State =
  | { status: 'loading' }
  | { status: 'ready'; data: HomeViewModel }
  | { status: 'error'; error: string };

export default function TodayPage() {
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    loadHomeSource().then((result) => {
      if (!active) return;
      setState(result.status === 'ready'
        ? { status: 'ready', data: createHomeViewModel(result.source) }
        : { status: 'error', error: result.error });
    });
    return () => {
      active = false;
    };
  }, []);

  if (state.status === 'loading') {
    return <p className="page-content home-loading" role="status">Đang tải lộ trình…</p>;
  }

  if (state.status === 'error') {
    return (
      <div className="page-content home-loading" role="alert">
        <h1>Không tải được lộ trình</h1>
        <p>{state.error}</p>
      </div>
    );
  }

  return <MainPage data={state.data} />;
}
