import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import './index.css';
import { AppProvider } from './lib/ctx';
import { Layout } from './components/Layout';
import Home from './pages/Home';
import { CategoryPage, RegionPage, SearchPage } from './pages/Listing';
import ArticlePage from './pages/Article';
import LivePage from './pages/Live';
import { About, HistoryPage, NotFound } from './pages/Static';

const MapPage = lazy(() => import('./pages/MapPage'));
const Account = lazy(() => import('./pages/Account'));
const Admin = lazy(() => import('./pages/Admin'));

function App() {
  const { pathname } = useLocation();
  return (
    <Layout>
      <Suspense fallback={<p>Yükleniyor…</p>}>
        {/* key: bölge değişince sekme durumu sıfırlanır */}
        <Routes key={pathname}>
          <Route path="/" element={<Home />} />
          <Route path="/bolge/:id" element={<RegionPage />} />
          <Route path="/kategori/:id" element={<CategoryPage />} />
          <Route path="/haber/:slug" element={<ArticlePage />} />
          <Route path="/:l/haber/:slug" element={<ArticlePage />} />
          <Route path="/canli" element={<LivePage />} />
          <Route path="/harita" element={<MapPage />} />
          <Route path="/tarih" element={<HistoryPage />} />
          <Route path="/ara" element={<SearchPage />} />
          <Route path="/hesap" element={<Account />} />
          <Route path="/yonetim" element={<Admin />} />
          <Route path="/hakkinda" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter><AppProvider><App /></AppProvider></BrowserRouter></StrictMode>);
