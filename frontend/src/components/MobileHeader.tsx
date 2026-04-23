import { useLocation } from 'react-router-dom';
import { Package } from 'lucide-react';

const PAGE_TITLES: Record<string, string> = {
  '/dashboard':   'Dashboard',
  '/produtos':    'Produtos',
  '/categorias':  'Categorias',
};

export function MobileHeader() {
  const { pathname } = useLocation();
  const title = PAGE_TITLES[pathname] ?? 'ProductHub';

  return (
    <header className="lg:hidden sticky top-0 z-20 bg-white border-b border-[#E5E7EB] px-4 h-14 flex items-center justify-between">
      {/* Logo — canto superior esquerdo */}
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 bg-[#2563EB] rounded-lg flex items-center justify-center flex-shrink-0">
          <Package className="w-4 h-4 text-white" />
        </div>
        <div className="leading-none">
          <p className="text-sm font-semibold text-[#111827]">Productfastm</p>
          <p className="text-[10px] text-[#6B7280] mt-0.5">{title}</p>
        </div>
      </div>
    </header>
  );
}
