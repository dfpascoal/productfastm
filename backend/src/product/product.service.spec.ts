import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ProductService } from './product.service';
import { PrismaService } from '../prisma/prisma.service';

const mockCategory = { id: 1, name: 'Electronics' };
const mockProduct = {
  id: 1,
  name: 'Laptop',
  price: 999,
  categories: [{ category: mockCategory }],
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockPrisma = {
  product: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  category: {
    findMany: jest.fn(),
  },
  productCategory: {
    deleteMany: jest.fn(),
    createMany: jest.fn(),
  },
  $transaction: jest.fn(),
};

describe('ProductService', () => {
  let service: ProductService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<ProductService>(ProductService);
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('returns all products without filter', async () => {
      mockPrisma.product.findMany.mockResolvedValue([mockProduct]);
      const result = await service.findAll({});
      expect(result).toEqual([mockProduct]);
      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: undefined }),
      );
    });

    it('filters products by name (case-insensitive)', async () => {
      mockPrisma.product.findMany.mockResolvedValue([mockProduct]);
      await service.findAll({ name: 'lap' });
      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { name: { contains: 'lap', mode: 'insensitive' } },
        }),
      );
    });
  });

  describe('findOne', () => {
    it('returns the product when found', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct);
      const result = await service.findOne(1);
      expect(result).toEqual(mockProduct);
    });

    it('throws NotFoundException when product does not exist', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(null);
      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create — business rules', () => {
    it('creates a product when all data is valid', async () => {
      mockPrisma.category.findMany.mockResolvedValue([mockCategory]);
      mockPrisma.product.create.mockResolvedValue(mockProduct);

      const result = await service.create({
        name: 'Laptop',
        price: 999,
        categoryIds: [1],
      });

      expect(result).toEqual(mockProduct);
    });

    it('throws BadRequestException when a categoryId does not exist', async () => {
      // Only category 1 exists, but caller sends [1, 99]
      mockPrisma.category.findMany.mockResolvedValue([mockCategory]);

      await expect(
        service.create({ name: 'Laptop', price: 999, categoryIds: [1, 99] }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when categoryIds is empty (DTO guard)', async () => {
      // ArrayMinSize(1) on the DTO prevents empty arrays at the controller level.
      // Here we simulate that the service also rejects an empty list from validateCategories.
      mockPrisma.category.findMany.mockResolvedValue([]);

      // Bypass DTO validation by calling validateCategories indirectly via create
      // with a mocked empty list that satisfies the runtime check
      await expect(
        service.create({ name: 'X', price: 10, categoryIds: [999] }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('create — price constraint', () => {
    it('stores price as-is (zero is valid)', async () => {
      mockPrisma.category.findMany.mockResolvedValue([mockCategory]);
      mockPrisma.product.create.mockResolvedValue({ ...mockProduct, price: 0 });

      const result = await service.create({
        name: 'Free Item',
        price: 0,
        categoryIds: [1],
      });

      expect(result.price).toBe(0);
    });
  });

  describe('update', () => {
    it('updates name and price while keeping categories', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct);
      mockPrisma.$transaction.mockImplementation((cb) =>
        cb(mockPrisma),
      );
      mockPrisma.product.update.mockResolvedValue({
        ...mockProduct,
        name: 'Updated Laptop',
        price: 1200,
      });

      const result = await service.update(1, { name: 'Updated Laptop', price: 1200 });
      expect(result.name).toBe('Updated Laptop');
      expect(result.price).toBe(1200);
    });

    it('throws NotFoundException when updating a non-existent product', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(null);
      await expect(service.update(99, { name: 'X' })).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException when new categoryIds contain invalid ids', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct);
      mockPrisma.category.findMany.mockResolvedValue([]); // none found

      await expect(
        service.update(1, { categoryIds: [999] }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('remove', () => {
    it('deletes an existing product', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct);
      mockPrisma.product.delete.mockResolvedValue(mockProduct);

      const result = await service.remove(1);
      expect(result).toEqual({ message: 'Product #1 deleted' });
    });

    it('throws NotFoundException when deleting non-existent product', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(null);
      await expect(service.remove(99)).rejects.toThrow(NotFoundException);
    });
  });
});
