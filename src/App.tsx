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

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/today" replace />} />
      <Route path="/today" element={<TodayPage />} />
      <Route path="/journey" element={<JourneyPage />} />
      <Route path="/concierge" element={<ConciergePage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/chat-history" element={<ChatHistoryPage />} />
      <Route path="/session" element={<SessionPage />} />
      <Route path="/guidance" element={<GuidanceDetailPage />} />
      <Route path="/plan-preview" element={<PlanPreviewPage />} />
      <Route path="/revision" element={<RevisionPage />} />
      <Route path="/journey/edit" element={<JourneyEditPage />} />
      <Route path="/session/edit" element={<SessionEditPage />} />
      <Route path="/draft-review" element={<DraftReviewPage />} />
      <Route path="/versions" element={<VersionHistoryPage />} />
      <Route path="/version/v2" element={<VersionViewPage />} />
      <Route path="/theme" element={<ThemePage />} />
      <Route path="*" element={<Navigate to="/today" replace />} />
    </Routes>
  );
}
