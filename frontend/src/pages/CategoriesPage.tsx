import { useState, useCallback, useEffect } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Plus, LayoutGrid, ChevronRight, X, Layers } from 'lucide-react';
import { toast } from 'sonner';
import { categoryApi, extractErrorMessage } from '../services/api';

export function CategoriesPage() {
  const { categories, loading, error, refetch } = useCategoriesWithRefetch();

  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState('');

  function openForm() {
    setName('');
    setParentId(null);
    setNameError('');
    setFormOpen(true);
  }

  async function handleCreate() {
    if (!name.trim()) {
      setNameError('Nome é obrigatório');
      return;
    }
    setSaving(true);
    try {
      await categoryApi.create({ name: name.trim(), parentId: parentId ?? undefined });
      toast.success('Categoria criada com sucesso!');
      setFormOpen(false);
      refetch();
    } catch (e) {
      toast.error(extractErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  // Separate roots from children
  const roots = categories.filter((c) => !c.parentId);
  const childrenOf = (id: number) => categories.filter((c) => c.parentId === id);

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-5 pb-24 lg:pb-8">
      {/* Hero — mesmo padrão das outras páginas */}
      <div className="bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] rounded-2xl p-6 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Categorias</h1>
            <p className="text-blue-100 text-sm mt-1">
              Organize os produtos em categorias e subcategorias
            </p>
            {!loading && (
              <p className="text-blue-200 text-xs mt-2 flex items-center gap-1.5">
                <LayoutGrid className="w-3.5 h-3.5" />
                {categories.length} categoria{categories.length !== 1 ? 's' : ''} cadastrada{categories.length !== 1 ? 's' : ''}
              </p>
            )}
          </div>
          <button
            onClick={openForm}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-[#2563EB] font-medium text-sm rounded-lg hover:bg-blue-50 transition-colors shadow-sm self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Nova categoria
          </button>
        </div>
      </div>

      {/* Content */}
      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-xl border border-[#E5E7EB] p-4 animate-pulse">
              <div className="h-4 bg-gray-100 rounded w-1/4 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-1/6" />
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      {!loading && !error && categories.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-16 h-16 rounded-full bg-[#F3F4F6] flex items-center justify-center">
            <LayoutGrid className="w-8 h-8 text-[#D1D5DB]" />
          </div>
          <p className="text-[#6B7280] font-medium">Nenhuma categoria cadastrada</p>
          <button
            onClick={openForm}
            className="text-sm text-[#2563EB] font-medium hover:underline"
          >
            Criar primeira categoria
          </button>
        </div>
      )}

      {!loading && !error && roots.length > 0 && (
        <div className="space-y-3">
          {roots.map((root) => {
            const children = childrenOf(root.id);
            return (
              <div key={root.id} className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
                {/* Root category */}
                <div className="flex items-center gap-3 px-5 py-4">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
                    <Layers className="w-4 h-4 text-[#2563EB]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-[#111827]">{root.name}</p>
                    <p className="text-xs text-[#6B7280]">
                      {root._count?.products ?? 0} produto{(root._count?.products ?? 0) !== 1 ? 's' : ''}
                      {children.length > 0 && ` · ${children.length} subcategoria${children.length !== 1 ? 's' : ''}`}
                    </p>
                  </div>
                  <span className="text-xs text-[#9CA3AF] bg-[#F9FAFB] px-2 py-0.5 rounded-full border border-[#E5E7EB]">
                    Raiz
                  </span>
                </div>

                {/* Children */}
                {children.length > 0 && (
                  <div className="border-t border-[#E5E7EB]">
                    {children.map((child, i) => (
                      <div
                        key={child.id}
                        className={`flex items-center gap-3 px-5 py-3 bg-[#F9FAFB] ${
                          i < children.length - 1 ? 'border-b border-[#E5E7EB]' : ''
                        }`}
                      >
                        <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF] ml-3 flex-shrink-0" />
                        <div className="w-7 h-7 rounded-md bg-white border border-[#E5E7EB] flex items-center justify-center flex-shrink-0">
                          <LayoutGrid className="w-3.5 h-3.5 text-[#6B7280]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-[#374151]">{child.name}</p>
                          <p className="text-xs text-[#9CA3AF]">
                            {child._count?.products ?? 0} produto{(child._count?.products ?? 0) !== 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Form modal */}
      <Dialog.Root open={formOpen} onOpenChange={setFormOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 z-50 animate-fade-in" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 bg-white rounded-xl p-6 w-full max-w-sm shadow-xl animate-zoom-in-95">
            <div className="flex items-center justify-between mb-5">
              <Dialog.Title className="text-base font-semibold text-[#111827]">
                Nova categoria
              </Dialog.Title>
              <Dialog.Close asChild>
                <button className="text-[#6B7280] hover:text-[#111827] transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </Dialog.Close>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#111827] mb-1.5">
                  Nome <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  value={name}
                  onChange={(e) => { setName(e.target.value); setNameError(''); }}
                  placeholder="Nome da categoria"
                  className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] transition-all ${
                    nameError ? 'border-[#DC2626]' : 'border-[#E5E7EB]'
                  }`}
                />
                {nameError && <p className="text-xs text-[#DC2626] mt-1">{nameError}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-[#111827] mb-1.5">
                  Subcategoria de <span className="text-[#9CA3AF] font-normal">(opcional)</span>
                </label>
                <select
                  value={parentId ?? ''}
                  onChange={(e) => setParentId(e.target.value ? Number(e.target.value) : null)}
                  className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] transition-all bg-white"
                >
                  <option value="">Nenhuma (categoria raiz)</option>
                  {categories
                    .filter((c) => !c.parentId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                </select>
                <p className="text-xs text-[#9CA3AF] mt-1">
                  Deixe em branco para criar uma categoria principal
                </p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setFormOpen(false)}
                className="flex-1 px-4 py-2 border border-[#E5E7EB] text-sm text-[#6B7280] rounded-lg hover:bg-[#F9FAFB] transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreate}
                disabled={saving}
                className="flex-1 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {saving && <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
                Criar categoria
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

function useCategoriesWithRefetch() {
  const [categories, setCategories] = useState<import('../types').Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(() => {
    setLoading(true);
    setError(null);
    categoryApi
      .list()
      .then(setCategories)
      .catch(() => setError('Erro ao carregar categorias'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { refetch(); }, [refetch]);

  return { categories, loading, error, refetch };
}
