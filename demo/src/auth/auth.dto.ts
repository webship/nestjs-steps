import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class SignInDto {
  @ApiProperty({ example: 'admin' })
  @IsString()
  @IsNotEmpty()
  username!: string;

  @ApiProperty({ example: 'its password' })
  @IsString()
  @IsNotEmpty()
  password!: string;
}

export class TokenDto {
  @ApiProperty({ description: 'A bearer token, valid for an hour.' })
  access_token!: string;
}

export class ProfileDto {
  @ApiProperty({ example: 'admin' })
  username!: string;

  @ApiProperty({ enum: ['admin', 'editor'] })
  role!: string;
}
