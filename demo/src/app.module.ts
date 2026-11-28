import { Module } from '@nestjs/common';
import { ApiModule } from './api.module.js';
import { AppController } from './app.controller.js';

// The API and the shop's page (Express only: its views need a view engine).
@Module({
  imports: [ApiModule],
  controllers: [AppController],
})
export class AppModule {}
