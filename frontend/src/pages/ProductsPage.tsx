import { useState, useCallback } from 'react';
import { Plus, Package } from 'lucide-react';
import { toast } from 'sonner';
import { useProducts } from '../hooks/useProducts';
import { useCategories } from '../hooks/useCategories';
import { useDebounce } from '../hooks/useDebounce';
import { productApi, extractErrorMessage } from '../services/api';
import { ProductCard } from '../components/ProductCard';
import { ProductForm } from '../components/ProductForm';
import { DeleteConfirm } from '../components/DeleteConfirm';
import { SearchBar } from '../components/SearchBar';
import { ProductSkeleton } from '../components/ProductSkeleton';
import type { Product } from '../types';

export function ProductsPage() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 400);
  const { products, loading, error, refetch } = useProducts(debouncedSearch);
  const { categories, refetch: refetchCategories } = useCategories();

  const [formOpen, setFormOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  function openCreate() {
    setSelectedProduct(null);
    setFormOpen(true);
  }

  function openEdit(product: Product) {
    setSelectedProduct(product);
    setFormOpen(true);
  }

  const handleSave = useCallback(
    async (values: { name: string; price: number; categoryIds: number[]; imageUrl?: string | null }) => {
      try {
        if (selectedProduct) {
          await productApi.update(selectedProduct.id, values);
          toast.success('Produto atualizado com sucesso!');
        } else {
          await productApi.create({ ...values, imageUrl: values.imageUrl ?? null });
          toast.success('Produto criado com sucesso!');
        }
        setFormOpen(false);
        refetch();
      } catch (e) {
        toast.error(extractErrorMessage(e));
        throw e;
      }
    },
    [selectedProduct, refetch],
  );

  const handleDelete = useCallback(async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await productApi.remove(toDelete.id);
      toast.success(`"${toDelete.name}" excluído`);
      refetch();
    } catch (e) {
      toast.error(extractErrorMessage(e));
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  }, [toDelete, refetch]);

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5 pb-24 lg:pb-8">
      {/* Hero */}
      <div className="bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] rounded-2xl p-6 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Gestão de Produtos</h1>
            <p className="text-blue-100 text-sm mt-1">
              Gerencie seu catálogo de forma simples e eficiente
            </p>
            {!loading && (
              <p className="text-blue-200 text-xs mt-2 flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5" />
                {products.length} produto{products.length !== 1 ? 's' : ''} cadastrado{products.length !== 1 ? 's' : ''}
              </p>
            )}
          </div>
          <button
            onClick={openCreate}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-[#2563EB] font-medium text-sm rounded-lg hover:bg-blue-50 transition-colors shadow-sm self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Novo produto
          </button>
        </div>
      </div>

      {/* Search */}
      <SearchBar onSearch={setSearch} />

      {/* Content */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => <ProductSkeleton key={i} />)}
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-16 h-16 rounded-full bg-[#F3F4F6] flex items-center justify-center">
            <Package className="w-8 h-8 text-[#D1D5DB]" />
          </div>
          <p className="text-[#6B7280] font-medium">
            {search ? 'Nenhum produto encontrado' : 'Nenhum produto cadastrado'}
          </p>
          {search ? (
            <p className="text-sm text-[#9CA3AF]">Tente outro termo de busca</p>
          ) : (
            <button
              onClick={openCreate}
              className="text-sm text-[#2563EB] font-medium hover:underline"
            >
              Adicionar primeiro produto
            </button>
          )}
        </div>
      )}

      {!loading && !error && products.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} onEdit={openEdit} onDelete={setToDelete} />
          ))}
        </div>
      )}

      <ProductForm
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSave={handleSave}
        product={selectedProduct}
        categories={categories}
        onCategoryCreated={refetchCategories}
      />

      <DeleteConfirm
        isOpen={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        productName={toDelete?.name ?? ''}
        loading={deleting}
      />
    </div>
  );
}
