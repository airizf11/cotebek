// cotebek/src/admin-tools/role-map.service.ts
import { Injectable } from '@nestjs/common';
import { DiscoveryService, MetadataScanner, Reflector } from '@nestjs/core';
import { PATH_METADATA, METHOD_METADATA } from '@nestjs/common/constants';
import { RequestMethod } from '@nestjs/common';
import { ROLES_KEY } from '../common/decorators/roles.decorator';
import { IS_PUBLIC_KEY } from '../common/decorators/public.decorator';

export interface RouteRoleInfo {
  controller: string;
  method: string;
  path: string;
  roles: string[] | null;
  isPublic: boolean;
  hasNoRoleGuard: boolean;
}

@Injectable()
export class RoleMapService {
  constructor(
    private discoveryService: DiscoveryService,
    private metadataScanner: MetadataScanner,
    private reflector: Reflector,
  ) {}

  build(): RouteRoleInfo[] {
    const result: RouteRoleInfo[] = [];

    for (const wrapper of this.discoveryService.getControllers()) {
      const instance = wrapper.instance;
      if (!instance) continue;

      const prototype = Object.getPrototypeOf(instance);
      const controllerPath: string =
        Reflect.getMetadata(PATH_METADATA, instance.constructor) ?? '';

      for (const methodName of this.metadataScanner.getAllMethodNames(
        prototype,
      )) {
        const handler = prototype[methodName];
        const httpMethod = Reflect.getMetadata(METHOD_METADATA, handler);
        if (httpMethod === undefined) continue;

        const routePath: string =
          Reflect.getMetadata(PATH_METADATA, handler) ?? '';
        const roles = this.reflector.get<string[] | undefined>(
          ROLES_KEY,
          handler,
        );
        const isPublic = !!this.reflector.get<boolean>(IS_PUBLIC_KEY, handler);

        result.push({
          controller: instance.constructor.name,
          method: RequestMethod[httpMethod] ?? String(httpMethod),
          path: `/${controllerPath}/${routePath}`.replace(/\/+/g, '/'),
          roles: roles ?? null,
          isPublic,
          hasNoRoleGuard: !roles && !isPublic,
        });
      }
    }

    return result.sort((a, b) => a.path.localeCompare(b.path));
  }
}
