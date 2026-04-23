import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { FilterProductDto } from './dto/filter-product.dto';

const PRODUCT_INCLUDE = {
  categories: {
    include: {
      category: { select: { id: true, name: true, parentId: true } },
    },
  },
} as const;

@Injectable()
export class ProductService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filter: FilterProductDto) {
    return this.prisma.product.findMany({
      where: filter.name
        ? { name: { contains: filter.name } }
        : undefined,
      include: PRODUCT_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: PRODUCT_INCLUDE,
    });
    if (!product) throw new NotFoundException(`Product #${id} not found`);
    return product;
  }

  async create(dto: CreateProductDto) {
    await this.validateCategories(dto.categoryIds);

    return this.prisma.product.create({
      data: {
        name: dto.name,
        price: dto.price,
        imageUrl: dto.imageUrl ?? null,
        categories: {
          create: dto.categoryIds.map((categoryId) => ({ categoryId })),
        },
      },
      include: PRODUCT_INCLUDE,
    });
  }

  async update(id: number, dto: UpdateProductDto) {
    await this.findOne(id);

    if (dto.categoryIds !== undefined) {
      await this.validateCategories(dto.categoryIds);
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.categoryIds !== undefined) {
        await tx.productCategory.deleteMany({ where: { productId: id } });
        await tx.productCategory.createMany({
          data: dto.categoryIds.map((categoryId) => ({ productId: id, categoryId })),
        });
      }

      return tx.product.update({
        where: { id },
        data: {
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.price !== undefined && { price: dto.price }),
          ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl }),
        },
        include: PRODUCT_INCLUDE,
      });
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.product.delete({ where: { id } });
    return { message: `Product #${id} deleted` };
  }

  private async validateCategories(categoryIds: number[]) {
    const found = await this.prisma.category.findMany({
      where: { id: { in: categoryIds } },
      select: { id: true },
    });

    if (found.length !== categoryIds.length) {
      const foundIds = found.map((c) => c.id);
      const missing = categoryIds.filter((id) => !foundIds.includes(id));
      throw new BadRequestException(
        `Categories not found: ${missing.join(', ')}`,
      );
    }
  }
}
