import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, of, tap } from 'rxjs';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const req = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      user?: { sub?: string };
      url?: string;
    }>();
    const key = req.headers['idempotency-key'];
    const userId = req.user?.sub;
    if (!key || !userId) {
      return next.handle();
    }

    const existing = await this.prisma.idempotencyKey.findUnique({
      where: { userId_key: { userId, key } },
    });
    if (existing) {
      return of(existing.responseJson);
    }

    return next.handle().pipe(
      tap(async (responseBody) => {
        try {
          await this.prisma.idempotencyKey.create({
            data: {
              userId,
              key,
              route: req.url ?? '',
              responseJson: (responseBody ?? {}) as any,
            },
          });
        } catch {
          // Ignore duplicate key race
        }
      }),
    );
  }
}
