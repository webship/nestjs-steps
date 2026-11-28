import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { HealthModule } from './health/health.module.js';
import { ProductsModule } from './products/products.module.js';

// The backend's API: signing in, the products, the health.
@Module({
  imports: [AuthModule, ProductsModule, HealthModule],
  exports: [ProductsModule],
})
export class ApiModule {}
