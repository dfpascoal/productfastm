import axios from 'axios';
import type {
  Category,
  Product,
  CreateProductPayload,
  UpdateProductPayload,
  CreateCategoryPayload,
} from '../types';

const http = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

export function extractErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (data?.message) {
      return Array.isArray(data.message) ? data.message.join(', ') : data.message;
    }
  }
  return 'Ocorreu um erro inesperado';
}

export const categoryApi = {
  list: () => http.get<Category[]>('/category').then((r) => r.data),
  get: (id: number) => http.get<Category>(`/category/${id}`).then((r) => r.data),
  create: (payload: CreateCategoryPayload) =>
    http.post<Category>('/category', payload).then((r) => r.data),
};

export const productApi = {
  list: (name?: string) =>
    http
      .get<Product[]>('/product', { params: name ? { name } : undefined })
      .then((r) => r.data),

  get: (id: number) => http.get<Product>(`/product/${id}`).then((r) => r.data),

  create: (payload: CreateProductPayload) =>
    http.post<Product>('/product', payload).then((r) => r.data),

  update: (id: number, payload: UpdateProductPayload) =>
    http.patch<Product>(`/product/${id}`, payload).then((r) => r.data),

  remove: (id: number) =>
    http.delete<{ message: string }>(`/product/${id}`).then((r) => r.data),
};
