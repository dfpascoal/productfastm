import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, LayoutGrid, TrendingUp, DollarSign, ArrowRight, Plus } from 'lucide-react';
import { productApi } from '../services/api';
import { useCategories } from '../hooks/useCategories';
import type { Product } from '../types';

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function StatCard({
  label,
  value,
  icon: Icon,
  loading,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  loading?: boolean;
}) {
  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 flex items-center gap-3">
      <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] flex items-center justify-center flex-shrink-0">
        <Icon className="w-4 h-4 text-[#2563EB]" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] text-[#6B7280] font-medium uppercase tracking-wide leading-none mb-1">
          {label}
        </p>
        {loading ? (
          <div className="h-5 w-16 bg-gray-100 rounded animate-pulse" />
        ) : (
          <p className="text-lg font-bold text-[#111827] truncate leading-none">{value}</p>
        )}
      </div>
    </div>
  );
}

export function Dashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { categories } = useCategories();

  useEffect(() => {
    productApi.list().then(setProducts).finally(() => setLoading(false));
  }, []);

  const totalProducts = products.length;
  const totalCategories = categories.length;
  const avgPrice =
    totalProducts > 0 ? products.reduce((s, p) => s + p.price, 0) / totalProducts : 0;
  const maxPrice = totalProducts > 0 ? Math.max(...products.map((p) => p.price)) : 0;

  const byCat = categories
    .map((cat) => ({
      name: cat.name,
      count: products.filter((p) =>
        p.categories.some((pc) => pc.category.id === cat.id),
      ).length,
    }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);

  const maxCount = byCat[0]?.count || 1;

  const recent = [...products]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5 pb-24 lg:pb-8">

      {/* Hero — mesmo padrão das outras páginas */}
      <div className="bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] rounded-2xl p-6 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <p className="text-blue-100 text-sm mt-1">
              Visão geral dos produtos
            </p>
            {!loading && (
              <p className="text-blue-200 text-xs mt-2 flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5" />
                {totalProducts} produto{totalProducts !== 1 ? 's' : ''} · {totalCategories} categoria{totalCategories !== 1 ? 's' : ''}
              </p>
            )}
          </div>
          <Link
            to="/produtos"
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-[#2563EB] font-medium text-sm rounded-lg hover:bg-blue-50 transition-colors shadow-sm self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Novo produto
          </Link>
        </div>
      </div>

      {/* Stat cards — 2 colunas no mobile, 4 no desktop */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard label="Produtos"    value={totalProducts}      icon={Package}    loading={loading} />
        <StatCard label="Categorias"  value={totalCategories}    icon={LayoutGrid} />
        <StatCard label="Preço médio" value={BRL.format(avgPrice)} icon={TrendingUp} loading={loading} />
        <StatCard label="Maior preço" value={BRL.format(maxPrice)} icon={DollarSign} loading={loading} />
      </div>

      {/* Charts — empilhados no mobile, lado a lado no desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Distribuição por categoria */}
        <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#111827]">Por categoria</h2>
            <Link
              to="/categorias"
              className="text-xs text-[#2563EB] hover:underline flex items-center gap-1"
            >
              Ver todas <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse space-y-1.5">
                  <div className="h-3 bg-gray-100 rounded w-1/3" />
                  <div className="h-2 bg-gray-100 rounded-full" />
                </div>
              ))}
            </div>
          ) : byCat.length === 0 ? (
            <p className="text-sm text-[#6B7280] py-6 text-center">
              Nenhum dado disponível ainda
            </p>
          ) : (
            <div className="space-y-3.5">
              {byCat.map(({ name, count }) => (
                <div key={name}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-[#374151] truncate mr-2">{name}</span>
                    <span className="text-xs text-[#6B7280] font-mono flex-shrink-0">{count}</span>
                  </div>
                  <div className="h-1.5 bg-[#F3F4F6] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#2563EB] rounded-full transition-all duration-700"
                      style={{ width: `${(count / maxCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Produtos recentes */}
        <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#111827]">Cadastros recentes</h2>
            <Link
              to="/produtos"
              className="text-xs text-[#2563EB] hover:underline flex items-center gap-1"
            >
              Ver todos <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="animate-pulse flex gap-3 items-center">
                  <div className="w-8 h-8 bg-gray-100 rounded-lg flex-shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 bg-gray-100 rounded w-3/4" />
                    <div className="h-2.5 bg-gray-100 rounded w-1/3" />
                  </div>
                  <div className="h-3 bg-gray-100 rounded w-14" />
                </div>
              ))}
            </div>
          ) : recent.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm text-[#6B7280] mb-2">Nenhum produto cadastrado</p>
              <Link to="/produtos" className="text-sm text-[#2563EB] font-medium hover:underline">
                Adicionar agora
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#F3F4F6]">
              {recent.map((p) => (
                <div key={p.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="w-8 h-8 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                    ) : (
                      <Package className="w-3.5 h-3.5 text-[#D1D5DB]" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-[#111827] truncate">{p.name}</p>
                    <p className="text-[11px] text-[#9CA3AF] truncate">
                      {p.categories.map((pc) => pc.category.name).join(', ')}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#111827] flex-shrink-0 font-mono">
                    {BRL.format(p.price)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
