import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';

// A product as a request makes one: its name and its price in cents, each checked.
export class CreateProductDto {
  @ApiProperty({ example: 'Webship test mug', description: 'The name the shop shows.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  name!: string;

  @ApiProperty({ type: 'integer', example: 1200, description: 'The price, in cents.' })
  @IsInt()
  @Min(0)
  price!: number;

  @ApiPropertyOptional({ example: 'Holds 300 ml.', description: 'A line about it, if any.' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;
}

// A product as the backend answers with it.
export class ProductDto {
  @ApiProperty({ type: 'integer', example: 4 })
  id!: number;

  @ApiProperty({ example: 'Webship test mug' })
  name!: string;

  @ApiProperty({ type: 'integer', example: 1200, description: 'The price, in cents.' })
  price!: number;

  @ApiPropertyOptional({ example: 'Holds 300 ml.' })
  description?: string;
}
