import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.category.findMany({
      include: {
        parent: { select: { id: true, name: true } },
        _count: { select: { children: true, products: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: number) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: { parent: true, children: true },
    });
    if (!category) throw new NotFoundException(`Category #${id} not found`);
    return category;
  }

  async create(dto: CreateCategoryDto) {
    if (dto.parentId) {
      const parent = await this.prisma.category.findUnique({
        where: { id: dto.parentId },
      });
      if (!parent) {
        throw new NotFoundException(`Parent category #${dto.parentId} not found`);
      }
    }

    return this.prisma.category.create({
      data: { name: dto.name, parentId: dto.parentId ?? null },
    });
  }

  // Detects if setting newParentId on categoryId would create a cycle.
  async wouldCreateLoop(categoryId: number, newParentId: number): Promise<boolean> {
    let currentId: number | null = newParentId;

    while (currentId !== null) {
      if (currentId === categoryId) return true;

      const cat = await this.prisma.category.findUnique({
        where: { id: currentId },
        select: { parentId: true },
      });

      if (!cat) break;
      currentId = cat.parentId;
    }

    return false;
  }

  async updateParent(id: number, parentId: number | null) {
    await this.findOne(id);

    if (parentId !== null) {
      const parent = await this.prisma.category.findUnique({ where: { id: parentId } });
      if (!parent) throw new NotFoundException(`Parent category #${parentId} not found`);

      if (await this.wouldCreateLoop(id, parentId)) {
        throw new ConflictException(
          'Setting this parent would create a hierarchy loop',
        );
      }
    }

    return this.prisma.category.update({
      where: { id },
      data: { parentId },
    });
  }
}
