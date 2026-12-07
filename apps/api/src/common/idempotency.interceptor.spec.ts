import { of, lastValueFrom } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { IdempotencyInterceptor } from './idempotency.interceptor';

describe('IdempotencyInterceptor', () => {
  it('returns stored response when Idempotency-Key was already seen for the user', async () => {
    const prisma = {
      idempotencyKey: {
        findUnique: vi.fn().mockResolvedValue({ responseJson: { ok: true, cached: true } }),
      },
    } as any;
    const interceptor = new IdempotencyInterceptor(prisma);
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({ headers: { 'idempotency-key': 'k1' }, user: { sub: 'u1' }, url: '/revision/1/rate' }),
      }),
    } as any;
    const handle = vi.fn().mockReturnValue(of({ ok: true, cached: false }));

    const obs = await interceptor.intercept(ctx, { handle });
    const result = await lastValueFrom(obs);
    expect(result).toEqual({ ok: true, cached: true });
    expect(handle).not.toHaveBeenCalled();
  });
});
