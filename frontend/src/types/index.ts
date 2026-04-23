export interface Category {
  id: number;
  name: string;
  parentId: number | null;
  parent?: { id: number; name: string } | null;
  _count?: { children: number; products: number };
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductCategory {
  category: Pick<Category, 'id' | 'name' | 'parentId'>;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  imageUrl: string | null;
  categories: ProductCategory[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductPayload {
  name: string;
  price: number;
  categoryIds: number[];
  imageUrl?: string | null;
}

export interface UpdateProductPayload {
  name?: string;
  price?: number;
  categoryIds?: number[];
  imageUrl?: string | null;
}

export interface CreateCategoryPayload {
  name: string;
  parentId?: number | null;
}

export interface ApiError {
  message: string | string[];
  statusCode: number;
  error?: string;
}
