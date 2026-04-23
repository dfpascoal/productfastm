import { IsString, IsOptional, IsNumber, Min, IsArray, ArrayMinSize, IsInt } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'Preço não pode ser negativo' })
  @Type(() => Number)
  price?: number;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'Produto deve ter pelo menos uma categoria' })
  @IsInt({ each: true })
  @Type(() => Number)
  categoryIds?: number[];

  @IsOptional()
  @IsString()
  imageUrl?: string;
}
