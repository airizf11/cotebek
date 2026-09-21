// cotebek/src/common/guards/superadmin.guard.ts
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SuperadminGuard implements CanActivate {
  constructor(private config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const email = request.user?.email;
    const allowedEmails = (this.config.get<string>('SUPERADMIN_EMAILS') ?? '')
      .split(',')
      .map((e) => e.trim());

    if (!email || !allowedEmails.includes(email)) {
      throw new ForbiddenException('Superadmin access required.');
    }
    return true;
  }
}
