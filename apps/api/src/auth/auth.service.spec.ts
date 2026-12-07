import { describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const mockPrisma = {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  } as any;

  it('signs and verifies a JWT payload', () => {
    const service = new AuthService(mockPrisma);
    const token = service.signToken({ sub: 'u1', email: 'a@b.com', role: 'STUDENT' });
    const decoded = service.verifyToken(token);
    expect(decoded.sub).toBe('u1');
    expect(decoded.email).toBe('a@b.com');
    expect(decoded.role).toBe('STUDENT');
  });

  it('throws UnauthorizedException on invalid token', () => {
    const service = new AuthService(mockPrisma);
    expect(() => service.verifyToken('invalid.token.value')).toThrow();
  });
});
