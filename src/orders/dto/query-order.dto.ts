// cotebek/src/orders/dto/query-order.dto.ts
import { IsOptional, IsEnum, IsString, IsDateString } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { OrderStatus } from 'src/common/constants/enums.constant';

export class QueryOrderDto extends PaginationDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @IsOptional()
  @IsEnum(['PAID', 'UNPAID'])
  paymentStatus?: 'PAID' | 'UNPAID';

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsString()
  customerId?: string;
}
