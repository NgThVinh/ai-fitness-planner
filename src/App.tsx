import { Navigate, Route, Routes } from 'react-router-dom';
import TodayPage from './pages/TodayPage';
import JourneyPage from './pages/JourneyPage';
import ConciergePage from './pages/ConciergePage';
import ProfilePage from './pages/ProfilePage';
import ChatHistoryPage from './pages/ChatHistoryPage';
import SessionPage from './pages/SessionPage';
import GuidanceDetailPage from './pages/GuidanceDetailPage';
import PlanPreviewPage from './pages/PlanPreviewPage';
import RevisionPage from './pages/RevisionPage';
import JourneyEditPage from './pages/JourneyEditPage';
import SessionEditPage from './pages/SessionEditPage';
import DraftReviewPage from './pages/DraftReviewPage';
import VersionHistoryPage from './pages/VersionHistoryPage';
import VersionViewPage from './pages/VersionViewPage';
import ThemePage from './pages/ThemePage';

import { demoMode } from './data/runtime';
import Availability from './components/Availability';
import { useLocale } from './i18n';
export default function App() {
  const { t } = useLocale();
  return (
    <>
    {demoMode && <div className="demo-notice" role="status">{t('errors:demo')}</div>}
    <Routes>
      <Route path="/" element={<Navigate to="/today" replace />} />
      <Route path="/today" element={<TodayPage />} />
      <Route path="/journey" element={<JourneyPage />} />
      <Route path="/concierge" element={demoMode ? <ConciergePage /> : <Availability />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/chat-history" element={demoMode ? <ChatHistoryPage /> : <Availability />} />
      <Route path="/session" element={<SessionPage />} />
      <Route path="/guidance" element={<GuidanceDetailPage />} />
      <Route path="/plan-preview" element={demoMode ? <PlanPreviewPage /> : <Availability />} />
      <Route path="/revision" element={demoMode ? <RevisionPage /> : <Availability />} />
      <Route path="/journey/edit" element={demoMode ? <JourneyEditPage /> : <Availability />} />
      <Route path="/session/edit" element={demoMode ? <SessionEditPage /> : <Availability />} />
      <Route path="/draft-review" element={demoMode ? <DraftReviewPage /> : <Availability />} />
      <Route path="/versions" element={demoMode ? <VersionHistoryPage /> : <Availability />} />
      <Route path="/version/v2" element={demoMode ? <VersionViewPage /> : <Availability />} />
      <Route path="/theme" element={demoMode ? <ThemePage /> : <Availability />} />
      <Route path="*" element={<Navigate to="/today" replace />} />
    </Routes>
    </>
  );
}
