import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { CategoryService } from './category.service';
import { PrismaService } from '../prisma/prisma.service';

const mockPrisma = {
  category: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
};

describe('CategoryService', () => {
  let service: CategoryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoryService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<CategoryService>(CategoryService);
    jest.clearAllMocks();
  });

  describe('wouldCreateLoop', () => {
    it('returns false when there is no loop', async () => {
      // Category chain: 3 → 2 → 1 (root). Checking if setting parent of 4 to 3 creates loop.
      mockPrisma.category.findUnique
        .mockResolvedValueOnce({ parentId: 2 })  // id=3
        .mockResolvedValueOnce({ parentId: 1 })  // id=2
        .mockResolvedValueOnce({ parentId: null }); // id=1

      const result = await service.wouldCreateLoop(4, 3);
      expect(result).toBe(false);
    });

    it('detects direct self-reference loop', async () => {
      // Category 1 trying to set itself as parent
      const result = await service.wouldCreateLoop(1, 1);
      expect(result).toBe(true);
    });

    it('detects indirect loop', async () => {
      // Chain: trying to set parent of A (id=1) to C (id=3),
      // but C → B → A, which would create A → C → B → A
      mockPrisma.category.findUnique
        .mockResolvedValueOnce({ parentId: 2 })  // id=3 → parent is 2
        .mockResolvedValueOnce({ parentId: 1 })  // id=2 → parent is 1 (the category we're testing)
      ;

      const result = await service.wouldCreateLoop(1, 3);
      expect(result).toBe(true);
    });
  });

  describe('create', () => {
    it('creates a root category (no parent)', async () => {
      mockPrisma.category.create.mockResolvedValue({ id: 1, name: 'Electronics', parentId: null });
      const result = await service.create({ name: 'Electronics' });
      expect(result.name).toBe('Electronics');
      expect(result.parentId).toBeNull();
    });

    it('creates a child category when parent exists', async () => {
      mockPrisma.category.findUnique.mockResolvedValue({ id: 1, name: 'Electronics' });
      mockPrisma.category.create.mockResolvedValue({ id: 2, name: 'Phones', parentId: 1 });

      const result = await service.create({ name: 'Phones', parentId: 1 });
      expect(result.parentId).toBe(1);
    });

    it('throws NotFoundException when parentId does not exist', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(null);
      await expect(service.create({ name: 'X', parentId: 99 })).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateParent', () => {
    it('throws ConflictException when loop would be created', async () => {
      // Category 1 exists
      mockPrisma.category.findUnique
        .mockResolvedValueOnce({ id: 1, name: 'A', parentId: null }) // findOne
        .mockResolvedValueOnce({ id: 2, name: 'B', parentId: null }) // parent exists check
        .mockResolvedValueOnce({ parentId: 1 });                      // loop walk: id=2 → parent=1

      await expect(service.updateParent(1, 2)).rejects.toThrow(ConflictException);
    });

    it('removes parent (sets to null) without loop check', async () => {
      mockPrisma.category.findUnique.mockResolvedValue({ id: 1, name: 'A', parentId: 2 });
      mockPrisma.category.update.mockResolvedValue({ id: 1, name: 'A', parentId: null });

      const result = await service.updateParent(1, null);
      expect(result.parentId).toBeNull();
    });
  });
});
