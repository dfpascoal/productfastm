import { NavLink } from 'react-router-dom';
import { Package, LayoutGrid, BarChart3 } from 'lucide-react';

const navItems = [
  { to: '/dashboard',   label: 'Dashboard',   icon: BarChart3 },
  { to: '/produtos',    label: 'Produtos',     icon: Package },
  { to: '/categorias',  label: 'Categorias',   icon: LayoutGrid },
];

export function Sidebar() {
  return (
    <div className="w-64 h-full bg-white border-r border-[#E5E7EB] flex flex-col">
      {/* Logo */}
      <div className="p-5 border-b border-[#E5E7EB]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-[#2563EB] rounded-lg flex items-center justify-center flex-shrink-0">
            <Package className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-semibold text-[#111827] text-sm leading-tight">Productfastm</p>
            <p className="text-xs text-[#6B7280]">Gerenciador de produtos</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111827]'
              }`
            }
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer — versão do sistema */}
      <div className="p-4 border-t border-[#E5E7EB]">
        <p className="text-xs text-[#9CA3AF] text-center">v1.0.0 · productfastm</p>
      </div>
    </div>
  );
}
