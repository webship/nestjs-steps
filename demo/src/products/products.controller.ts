import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { CreateProductDto, ProductDto } from './product.dto.js';
import { ProductsService } from './products.service.js';

// Anyone reads the products; a signed-in account adds one; only an admin removes one (a 403 for any other, which
// the document leaves out on purpose: the docs then show that answer as "Undocumented").
@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  // ?fields=name,price answers with those fields of each product only: the document describes the whole product, so
  // such an answer does not match it (the pack's suite shows that its schema check sees it).
  @Get()
  @ApiOperation({ summary: 'List the products' })
  @ApiQuery({ name: 'fields', required: false, description: 'Only these fields of each product, as "name,price".' })
  @ApiOkResponse({ type: [ProductDto] })
  findAll(@Query('fields') fields?: string) {
    const all = this.products.findAll();
    if (!fields) return all;
    const wanted = fields.split(',').map((f) => f.trim());
    return all.map((p) => Object.fromEntries(Object.entries(p).filter(([key]) => wanted.includes(key))));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a product' })
  @ApiOkResponse({ type: ProductDto })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.products.findOne(id);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Add a product' })
  @ApiCreatedResponse({ type: ProductDto })
  @ApiUnauthorizedResponse({ description: 'Not signed in' })
  create(@Body() dto: CreateProductDto) {
    return this.products.create(dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin')
  @ApiOperation({ summary: 'Remove a product' })
  @ApiNoContentResponse({ description: 'Removed' })
  remove(@Param('id', ParseIntPipe) id: number) {
    this.products.remove(id);
  }
}
