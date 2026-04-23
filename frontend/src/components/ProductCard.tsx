import { Pencil, Trash2, Package } from 'lucide-react';
import type { Product } from '../types';

interface ProductCardProps {
  product: Product;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function ProductCard({ product, onEdit, onDelete }: ProductCardProps) {
  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 flex flex-col">
      {/* Imagem */}
      <div className="h-44 bg-[#F9FAFB] flex items-center justify-center overflow-hidden">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <Package className="w-14 h-14 text-[#D1D5DB]" />
        )}
      </div>

      <div className="p-4 flex flex-col gap-3 flex-1">
        <div>
          <h3 className="font-semibold text-[#111827] truncate">{product.name}</h3>
          <p className="text-xl font-bold text-[#2563EB] mt-0.5">
            {BRL.format(product.price)}
          </p>
        </div>

        {/* Categorias */}
        <div className="flex flex-wrap gap-1.5">
          {product.categories.map((pc) => (
            <span
              key={pc.category.id}
              className="px-2.5 py-0.5 bg-[#F9FAFB] border border-[#E5E7EB] text-[#6B7280] rounded-full text-xs"
            >
              {pc.category.name}
            </span>
          ))}
        </div>

        {/* Ações */}
        <div className="flex gap-2 mt-auto pt-1">
          <button
            onClick={() => onEdit(product)}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" />
            Editar
          </button>
          <button
            onClick={() => onDelete(product)}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 border border-[#DC2626] text-[#DC2626] hover:bg-[#DC2626] hover:text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Excluir
          </button>
        </div>
      </div>
    </div>
  );
}
