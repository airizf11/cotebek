// cotebek/src/common/dto/query-audit-logs.dto.ts
import { IsOptional, IsString, IsUUID, IsIn } from 'class-validator';
import { PaginationDto } from './pagination.dto';
import { AUDIT_ACTIONS } from '../constants/enums.constant';

export class QueryAuditLogsDto extends PaginationDto {
  @IsOptional()
  @IsString()
  entity?: string;

  @IsOptional()
  @IsIn(Object.values(AUDIT_ACTIONS))
  action?: string;

  @IsOptional()
  @IsUUID()
  entityId?: string;

  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsOptional()
  @IsString()
  actorType?: string;

  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;
}
