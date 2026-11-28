import { ValidationPipe } from '@nestjs/common';

// Each body is checked against its class (class-validator): what the class does not declare is refused, and a value
// is turned into its declared type (a path's id into a number).
export function validation(): ValidationPipe {
  return new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });
}
