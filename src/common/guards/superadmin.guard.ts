// cotebek/src/common/guards/superadmin.guard.ts
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

@Injectable()
export class SuperadminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const email = request.user?.email;
    const allowedEmails = (process.env.SUPERADMIN_EMAILS ?? '')
      .split(',')
      .map((e) => e.trim());

    if (!email || !allowedEmails.includes(email)) {
      throw new ForbiddenException('Superadmin access required.');
    }
    return true;
  }
}
