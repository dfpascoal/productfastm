import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';
import type { Product } from '../../types';

interface ProductCardProps {
  product: Product;
  onDelete: (product: Product) => void;
}

export function ProductCard({ product, onDelete }: ProductCardProps) {
  const categoryNames = product.categories.map((pc) => pc.category.name).join(', ');

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1 min-w-0">
        <h3 className="font-semibold text-[#111827] truncate">{product.name}</h3>
        <p className="text-sm text-[#6B7280] truncate">{categoryNames || '—'}</p>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-3 flex-shrink-0">
        <span className="font-semibold text-[#111827]">
          {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(product.price)}
        </span>

        <div className="flex gap-2">
          <Link to={`/products/${product.id}/edit`}>
            <Button variant="ghost" className="text-xs py-1.5 px-3">Edit</Button>
          </Link>
          <Button variant="danger" className="text-xs py-1.5 px-3" onClick={() => onDelete(product)}>
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}
