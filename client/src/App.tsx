import { Component, lazy, Suspense, type ReactNode } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { I18nProvider, useI18n } from './context/I18nContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Forum from './pages/Forum';
import Search from './pages/Search';

const NoteDetail = lazy(() => import('./pages/NoteDetail'));
const NoteEditor = lazy(() => import('./pages/NoteEditor'));
const Profile = lazy(() => import('./pages/Profile'));
const ForumPost = lazy(() => import('./pages/ForumPost'));
const Admin = lazy(() => import('./pages/Admin'));

class RouteBoundary extends Component<
  { path: string; reloadMessage: string; reloadLabel: string; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(previous: Readonly<typeof this.props>) {
    if (this.state.failed && previous.path !== this.props.path) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (this.state.failed) {
      return (
        <section className="mx-auto max-w-xl px-5 py-14 text-center">
          <p role="alert" className="mb-4 text-sm text-slate-800">{this.props.reloadMessage}</p>
          <button type="button" className="min-h-11 rounded-md bg-slate-800 px-4 text-sm text-white"
            onClick={() => window.location.reload()}>{this.props.reloadLabel}</button>
        </section>
      );
    }
    return this.props.children;
  }
}

function PageLoader({ children }: { children: ReactNode }) {
  const { locale, t } = useI18n();
  const { pathname } = useLocation();
  const message = locale === 'zh' ? '该页面未能载入。可以重试，或用导航栏打开其他页面。'
    : 'This page did not load. Try again or open a different page from the navigation.';
  return (
    <RouteBoundary path={pathname} reloadMessage={message} reloadLabel={locale === 'zh' ? '重新载入' : 'Reload page'}>
      <Suspense fallback={
        <p role="status" className="mx-auto max-w-xl px-5 py-14 text-center text-sm text-slate-700">
          {t('common.loading')}
        </p>
      }>
        {children}
      </Suspense>
    </RouteBoundary>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <I18nProvider>
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <PageLoader>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/notes/:id" element={<NoteDetail />} />
            <Route
              path="/notes/new"
              element={
                <ProtectedRoute>
                  <NoteEditor />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notes/:id/edit"
              element={
                <ProtectedRoute>
                  <NoteEditor />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route path="/profile/:userId" element={<Profile />} />
            <Route path="/forum" element={<Forum />} />
            <Route path="/forum/:id" element={<ForumPost />} />
            <Route
              path="/forum/new"
              element={
                <ProtectedRoute>
                  <ForumPost />
                </ProtectedRoute>
              }
            />
            <Route path="/search" element={<Search />} />
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <Admin />
                </AdminRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </PageLoader>
      </main>
      <Footer />
    </div>
    </I18nProvider>
  );
}
