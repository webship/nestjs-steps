import { Controller, Get, Render } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { ProductsService } from './products/products.service.js';

// The shop's page, drawn on the server from views/shop.hbs.
@ApiExcludeController()
@Controller()
export class AppController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @Render('shop')
  shop() {
    return { title: 'Webship shop', products: this.products.findAll() };
  }
}
