import { useState, useEffect, useRef, useCallback } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Upload, Trash2, Package, Plus, Check } from 'lucide-react';
import { toast } from 'sonner';
import { categoryApi, extractErrorMessage } from '../services/api';
import type { Category, Product } from '../types';

const schema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  price: z
    .number({ invalid_type_error: 'Preço deve ser um número' })
    .min(0, 'Preço não pode ser negativo'),
  categoryIds: z.array(z.number()).min(1, 'Selecione pelo menos uma categoria'),
});

type FormValues = z.infer<typeof schema>;

interface ProductFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (values: FormValues & { imageUrl?: string | null }) => Promise<void>;
  product?: Product | null;
  categories: Category[];
  onCategoryCreated?: () => void;
}

async function compressImage(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const MAX = 480;
        const ratio = Math.min(MAX / img.width, MAX / img.height, 1);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

// ─── Price Input ────────────────────────────────────────────────────────────

function toDisplay(value: number) {
  if (!value && value !== 0) return '';
  return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function parseRaw(raw: string): number {
  // Accept both "1.299,90" (BRL) and "1299.90" (EN) formats
  const cleaned = raw.replace(/\./g, '').replace(',', '.');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : Math.max(0, num);
}

function PriceInput({
  value,
  onChange,
  error,
}: {
  value: number;
  onChange: (v: number) => void;
  error?: string;
}) {
  const [focused, setFocused] = useState(false);
  const [raw, setRaw] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFocus() {
    setFocused(true);
    // Show raw decimal for easy editing (e.g. "1299.90")
    setRaw(value > 0 ? value.toFixed(2).replace('.', ',') : '');
  }

  function handleBlur() {
    setFocused(false);
    onChange(parseRaw(raw));
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    // Allow digits, comma and dot only
    const val = e.target.value.replace(/[^\d.,]/g, '');
    setRaw(val);
  }

  const hasError = Boolean(error);

  return (
    <div>
      <label className="block text-sm font-medium text-[#111827] mb-1.5">
        Preço <span className="text-[#DC2626]">*</span>
      </label>

      <div
        onClick={() => inputRef.current?.focus()}
        className={`flex items-center rounded-lg border overflow-hidden transition-all cursor-text ${
          hasError
            ? 'border-[#DC2626] ring-1 ring-[#DC2626]'
            : focused
            ? 'border-[#2563EB] ring-2 ring-[#2563EB]/20'
            : 'border-[#E5E7EB] hover:border-[#D1D5DB]'
        }`}
      >
        {/* Prefixo R$ */}
        <div className="flex items-center gap-1 px-3 py-2.5 bg-[#F9FAFB] border-r border-[#E5E7EB] select-none flex-shrink-0">
          <span className="text-sm font-semibold text-[#374151]">R$</span>
        </div>

        {/* Input */}
        <input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          value={focused ? raw : toDisplay(value)}
          placeholder="0,00"
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChange={handleChange}
          className="flex-1 px-3 py-2.5 text-sm text-[#111827] bg-white outline-none placeholder:text-[#9CA3AF] font-mono min-w-0"
        />

        {/* Valor formatado hint quando não está em foco */}
        {!focused && value > 0 && (
          <span className="pr-3 text-xs text-[#9CA3AF] select-none flex-shrink-0">BRL</span>
        )}
      </div>

      {error && <p className="text-xs text-[#DC2626] mt-1.5">{error}</p>}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────

export function ProductForm({
  isOpen,
  onClose,
  onSave,
  product,
  categories: initialCategories,
  onCategoryCreated,
}: ProductFormProps) {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Inline category creation state
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [showCatForm, setShowCatForm] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatParentId, setNewCatParentId] = useState<number | null>(null);
  const [savingCat, setSavingCat] = useState(false);

  // Sync categories when parent prop changes
  useEffect(() => {
    setCategories(initialCategories);
  }, [initialCategories]);

  const roots = categories.filter((c) => !c.parentId);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', price: 0, categoryIds: [] },
  });

  useEffect(() => {
    if (isOpen) {
      if (product) {
        reset({
          name: product.name,
          price: product.price,
          categoryIds: product.categories.map((pc) => pc.category.id),
        });
        setImagePreview(product.imageUrl ?? null);
      } else {
        reset({ name: '', price: 0, categoryIds: [] });
        setImagePreview(null);
      }
      setShowCatForm(false);
      setNewCatName('');
      setNewCatParentId(null);
    }
  }, [isOpen, product, reset]);

  async function handleFile(file: File) {
    if (!file.type.startsWith('image/')) return;
    setImagePreview(await compressImage(file));
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  const handleCreateCategory = useCallback(async () => {
    if (!newCatName.trim()) return;
    setSavingCat(true);
    try {
      const created = await categoryApi.create({
        name: newCatName.trim(),
        parentId: newCatParentId ?? undefined,
      });
      // Add to local list immediately — no page reload needed
      setCategories((prev) => [...prev, created]);
      toast.success(`Categoria "${created.name}" criada`);
      setNewCatName('');
      setNewCatParentId(null);
      setShowCatForm(false);
      onCategoryCreated?.();
    } catch (e) {
      toast.error(extractErrorMessage(e));
    } finally {
      setSavingCat(false);
    }
  }, [newCatName, newCatParentId, onCategoryCreated]);

  async function onSubmit(values: FormValues) {
    setSaving(true);
    try {
      await onSave({ ...values, imageUrl: imagePreview });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog.Root open={isOpen} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-50 animate-fade-in" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 bg-white rounded-xl w-full max-w-lg shadow-xl animate-zoom-in-95 max-h-[92vh] overflow-y-auto">

          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-[#E5E7EB] px-6 py-4 flex items-center justify-between rounded-t-xl z-10">
            <Dialog.Title className="text-base font-semibold text-[#111827]">
              {product ? 'Editar produto' : 'Novo produto'}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button className="text-[#6B7280] hover:text-[#111827] transition-colors">
                <X className="w-4 h-4" />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5">

            {/* Upload de foto */}
            <div>
              <label className="block text-sm font-medium text-[#111827] mb-2">
                Foto do produto
              </label>
              {imagePreview ? (
                <div className="relative rounded-lg overflow-hidden border border-[#E5E7EB] h-44">
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImagePreview(null)}
                    className="absolute top-2 right-2 w-7 h-7 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-[#DC2626]" />
                  </button>
                </div>
              ) : (
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`h-32 rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors ${
                    isDragging
                      ? 'border-[#2563EB] bg-blue-50'
                      : 'border-[#E5E7EB] hover:border-[#2563EB] hover:bg-[#F9FAFB]'
                  }`}
                >
                  <Upload className="w-4 h-4 text-[#6B7280]" />
                  <p className="text-xs text-[#6B7280] text-center">
                    Clique ou arraste uma imagem<br />
                    <span className="text-[#9CA3AF]">PNG, JPG ou WebP</span>
                  </p>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                  e.target.value = '';
                }}
              />
            </div>

            {/* Nome */}
            <div>
              <label className="block text-sm font-medium text-[#111827] mb-1.5">
                Nome <span className="text-[#DC2626]">*</span>
              </label>
              <input
                {...register('name')}
                placeholder="Nome do produto"
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] transition-all ${
                  errors.name ? 'border-[#DC2626]' : 'border-[#E5E7EB]'
                }`}
              />
              {errors.name && <p className="text-xs text-[#DC2626] mt-1">{errors.name.message}</p>}
            </div>

            {/* Preço — input com formatação BRL */}
            <Controller
              name="price"
              control={control}
              render={({ field }) => (
                <PriceInput
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.price?.message}
                />
              )}
            />

            {/* Categorias com criação inline */}
            <Controller
              name="categoryIds"
              control={control}
              render={({ field }) => (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-sm font-medium text-[#111827]">
                      Categorias <span className="text-[#DC2626]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowCatForm((v) => !v)}
                      className="flex items-center gap-1 text-xs text-[#2563EB] hover:underline"
                    >
                      <Plus className="w-3 h-3" />
                      Nova categoria
                    </button>
                  </div>

                  {/* Inline category form */}
                  {showCatForm && (
                    <div className="mb-3 p-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg space-y-2">
                      <input
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleCreateCategory())}
                        placeholder="Nome da categoria"
                        className="w-full px-3 py-1.5 border border-[#E5E7EB] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        autoFocus
                      />
                      <select
                        value={newCatParentId ?? ''}
                        onChange={(e) => setNewCatParentId(e.target.value ? Number(e.target.value) : null)}
                        className="w-full px-3 py-1.5 border border-[#E5E7EB] rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      >
                        <option value="">Categoria principal</option>
                        {roots.map((c) => (
                          <option key={c.id} value={c.id}>
                            Subcategoria de: {c.name}
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleCreateCategory}
                          disabled={savingCat || !newCatName.trim()}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2563EB] text-white text-xs font-medium rounded-md hover:bg-[#1D4ED8] disabled:opacity-50 transition-colors"
                        >
                          {savingCat
                            ? <span className="w-3 h-3 border border-white/40 border-t-white rounded-full animate-spin" />
                            : <Check className="w-3 h-3" />
                          }
                          Criar
                        </button>
                        <button
                          type="button"
                          onClick={() => { setShowCatForm(false); setNewCatName(''); setNewCatParentId(null); }}
                          className="px-3 py-1.5 text-xs text-[#6B7280] border border-[#E5E7EB] rounded-md hover:bg-white transition-colors"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Category toggle chips */}
                  <div className={`rounded-lg border p-3 min-h-[52px] flex flex-wrap gap-2 ${
                    errors.categoryIds ? 'border-[#DC2626]' : 'border-[#E5E7EB]'
                  }`}>
                    {categories.length === 0 ? (
                      <span className="text-xs text-[#9CA3AF] flex items-center gap-1.5">
                        <Package className="w-3.5 h-3.5" />
                        Nenhuma categoria. Crie uma acima.
                      </span>
                    ) : (
                      categories.map((cat) => {
                        const selected = field.value.includes(cat.id);
                        const label = cat.parentId
                          ? `${categories.find((c) => c.id === cat.parentId)?.name ?? ''} › ${cat.name}`
                          : cat.name;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() =>
                              field.onChange(
                                selected
                                  ? field.value.filter((id) => id !== cat.id)
                                  : [...field.value, cat.id],
                              )
                            }
                            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                              selected
                                ? 'bg-[#2563EB] text-white border-[#2563EB]'
                                : 'bg-white text-[#6B7280] border-[#E5E7EB] hover:border-[#2563EB] hover:text-[#2563EB]'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })
                    )}
                  </div>
                  {errors.categoryIds && (
                    <p className="text-xs text-[#DC2626] mt-1">{errors.categoryIds.message}</p>
                  )}
                </div>
              )}
            />

            {/* Botões */}
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-[#E5E7EB] text-sm text-[#6B7280] rounded-lg hover:bg-[#F9FAFB] transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {saving && <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
                {product ? 'Salvar alterações' : 'Criar produto'}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
