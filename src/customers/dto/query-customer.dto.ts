// cotebek/src/customers/dto/query-customer.dto.ts
import { IsEnum, IsOptional, IsString, Length } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { Gender } from 'src/common/constants/enums.constant';

export class QueryCustomerDto extends PaginationDto {
  @IsOptional()
  @IsString()
  search?: string; // search by name or phone

  @IsOptional()
  @IsString()
  @Length(1, 1, { message: 'nameStartsWith must be a single letter.' })
  nameStartsWith?: string;

  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  district?: string;

  @IsOptional()
  @IsString()
  tag?: string; // filter by single tag

  @IsOptional()
  @IsString()
  sortBy?: 'name_asc' | 'name_desc' | 'created_at_desc';
}
