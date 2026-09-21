// cotebek/src/transactions/dto/get-transactions.dto.ts
import { IsIn, IsOptional, IsString } from 'class-validator';
import { TransactionCategory } from 'src/common/constants/enums.constant';
import { PaginationDto } from 'src/common/dto/pagination.dto';

export class GetTransactionsDto extends PaginationDto {
  @IsOptional() @IsString() startDate?: string;
  @IsOptional() @IsString() endDate?: string;
  @IsOptional() @IsString() type?: string;
  @IsOptional() @IsString() search?: string;

  @IsOptional()
  @IsIn(Object.values(TransactionCategory))
  category?: string;
}
