import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { JwtPayload } from '../../../../src/auth/types/auth.types';

export const CurrentUser = createParamDecorator(
  (data: keyof JwtPayload | null, ctx: ExecutionContext) => {
    const req = ctx
      .switchToHttp()
      .getRequest<Request & { user?: JwtPayload }>();

    return data ? req['user']?.[data] : req['user'];
  },
);
