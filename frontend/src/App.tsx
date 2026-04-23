import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { BottomNav } from './components/BottomNav';
import { MobileHeader } from './components/MobileHeader';
import { Dashboard } from './pages/Dashboard';
import { ProductsPage } from './pages/ProductsPage';
import { CategoriesPage } from './pages/CategoriesPage';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#F9FAFB] flex">

        {/* Sidebar — desktop only */}
        <aside className="hidden lg:flex flex-col w-64 flex-shrink-0 sticky top-0 h-screen">
          <Sidebar />
        </aside>

        {/* Main content */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Mobile header com logo — visible somente no mobile */}
          <MobileHeader />

          <main className="flex-1 overflow-auto pb-16 lg:pb-0">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/produtos" element={<ProductsPage />} />
              <Route path="/categorias" element={<CategoriesPage />} />
            </Routes>
          </main>
        </div>

      </div>

      {/* Bottom nav — mobile only */}
      <BottomNav />
    </BrowserRouter>
  );
}
