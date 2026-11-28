import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductDto, ProductDto } from './product.dto.js';

// The products, in memory: the demo's own three at each start, and what the scenarios add and remove.
@Injectable()
export class ProductsService {
  private products: ProductDto[] = [
    { id: 1, name: 'Notebook', price: 450 },
    { id: 2, name: 'Pencil', price: 120 },
    { id: 3, name: 'Backpack', price: 3900 },
  ];
  private nextId = 4;

  findAll(): ProductDto[] {
    return this.products;
  }

  findOne(id: number): ProductDto {
    const product = this.products.find((p) => p.id === id);
    if (!product) throw new NotFoundException(`Product ${id} not found`);
    return product;
  }

  create(dto: CreateProductDto): ProductDto {
    const product: ProductDto = { id: this.nextId++, name: dto.name, price: dto.price };
    if (dto.description !== undefined) product.description = dto.description;
    this.products.push(product);
    return product;
  }

  remove(id: number): void {
    this.findOne(id);
    this.products = this.products.filter((p) => p.id !== id);
  }
}
