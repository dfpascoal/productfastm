import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import {
  BarChart3,
  Package,
  LayoutGrid,
  MoreHorizontal,
  X,
} from 'lucide-react';

type NavItem = {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
};

const ALL_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: BarChart3 },
  { to: '/produtos',  label: 'Produtos',  icon: Package },
  { to: '/categorias', label: 'Categorias', icon: LayoutGrid },
];

// First 3 appear directly in the bar; the rest go into "Mais"
const PRIMARY_ITEMS = ALL_ITEMS.slice(0, 3);
const OVERFLOW_ITEMS = ALL_ITEMS.slice(3);

function isActive(pathname: string, to: string) {
  if (to === '/') return pathname === '/';
  return pathname === to || pathname.startsWith(to + '/');
}

export function BottomNav() {
  const { pathname } = useLocation();
  const [sheetOpen, setSheetOpen] = useState(false);
  const hasOverflow = OVERFLOW_ITEMS.length > 0;

  return (
    <>
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur border-t border-[#E5E7EB] lg:hidden"
        aria-label="Navegação inferior"
      >
        <div className="flex h-16 items-center justify-around px-2 max-w-lg mx-auto">
          {PRIMARY_ITEMS.map((item) => {
            const active = isActive(pathname, item.to);
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className="relative flex flex-col items-center justify-center gap-1 w-16 py-2 text-xs transition-colors"
                aria-current={active ? 'page' : undefined}
              >
                {/* Active indicator pill */}
                <span
                  className={`absolute top-1 h-1 w-5 rounded-full transition-all duration-200 ${
                    active ? 'bg-[#2563EB] opacity-100' : 'opacity-0'
                  }`}
                />
                <Icon
                  className={`h-5 w-5 transition-colors ${
                    active ? 'text-[#2563EB]' : 'text-[#6B7280]'
                  }`}
                  strokeWidth={active ? 2.5 : 2}
                />
                <span
                  className={`leading-none font-medium transition-colors ${
                    active ? 'text-[#2563EB]' : 'text-[#6B7280]'
                  }`}
                >
                  {item.label}
                </span>
              </NavLink>
            );
          })}

          {/* "Mais" button — always shown so users know there are more pages */}
          {hasOverflow && (
            <button
              onClick={() => setSheetOpen(true)}
              className="flex flex-col items-center justify-center gap-1 w-16 py-2 text-xs text-[#6B7280] transition-colors active:scale-95"
              aria-label="Mais opções"
            >
              <MoreHorizontal className="h-5 w-5" strokeWidth={2} />
              <span className="leading-none font-medium">Mais</span>
            </button>
          )}
        </div>
      </nav>

      {/* Bottom sheet — slides up from bottom */}
      <Dialog.Root open={sheetOpen} onOpenChange={setSheetOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/40 z-50 lg:hidden animate-fade-in" />
          <Dialog.Content
            className="fixed bottom-0 left-0 right-0 z-50 lg:hidden bg-white rounded-t-2xl shadow-2xl animate-slide-in-bottom focus:outline-none"
            aria-describedby={undefined}
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-[#E5E7EB]" />
            </div>

            <div className="px-4 pb-2 flex items-center justify-between">
              <Dialog.Title className="text-base font-semibold text-[#111827]">
                Navegação
              </Dialog.Title>
              <Dialog.Close asChild>
                <button className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[#F3F4F6] transition-colors">
                  <X className="w-4 h-4 text-[#6B7280]" />
                </button>
              </Dialog.Close>
            </div>

            <div className="px-4 pb-6 pt-2 grid grid-cols-2 gap-2">
              {ALL_ITEMS.map((item) => {
                const active = isActive(pathname, item.to);
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSheetOpen(false)}
                    className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[#F9FAFB] text-[#374151] hover:bg-[#F3F4F6]'
                    }`}
                  >
                    <Icon
                      className="h-4 w-4 flex-shrink-0"
                      strokeWidth={active ? 2.5 : 2}
                    />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>

            {/* Safe area for home indicator */}
            <div className="h-safe-bottom" />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
