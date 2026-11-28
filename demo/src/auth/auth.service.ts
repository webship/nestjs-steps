import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

interface Account {
  username: string;
  role: 'admin' | 'editor';
  password: string | undefined;
}

// The demo's two accounts, their passwords from the environment, never in the code: NESTJS_ADMIN_PASSWORD and
// NESTJS_EDITOR_PASSWORD (the pack's suite reads the same). An account without a password does not sign in.
@Injectable()
export class AuthService {
  private readonly accounts: Account[] = [
    { username: 'admin', role: 'admin', password: process.env.NESTJS_ADMIN_PASSWORD },
    { username: 'editor', role: 'editor', password: process.env.NESTJS_EDITOR_PASSWORD },
  ];

  constructor(private readonly jwt: JwtService) {}

  async signIn(username: string, password: string): Promise<{ access_token: string }> {
    const account = this.accounts.find((a) => a.username === username);
    if (!account || !account.password || account.password !== password) {
      throw new UnauthorizedException('Invalid username or password');
    }
    return { access_token: await this.jwt.signAsync({ sub: account.username, role: account.role }) };
  }
}
