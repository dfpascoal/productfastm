import { IsString, IsNotEmpty, IsNumber, Min, IsArray, ArrayMinSize, IsInt, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsNumber()
  @Min(0, { message: 'Preço não pode ser negativo' })
  @Type(() => Number)
  price: number;

  @IsArray()
  @ArrayMinSize(1, { message: 'Produto deve ter pelo menos uma categoria' })
  @IsInt({ each: true })
  @Type(() => Number)
  categoryIds: number[];

  @IsOptional()
  @IsString()
  imageUrl?: string;
}
