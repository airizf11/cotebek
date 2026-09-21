// cotebek/src/transactions/transactions.controller.ts
import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  Get,
  Query,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { Roles } from 'src/common/decorators/roles.decorator';
import {
  ApiResponse,
  ApiSecurity,
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { APP_ROLES } from 'src/common/constants/enums.constant';
import { DualAuthGuard } from 'src/auth/dual-auth/dual-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { SkipThrottle } from '@nestjs/throttler';
import { GetTransactionsDto } from './dto/get-transactions.dto';
import { DeleteReasonDto } from 'src/common/dto/delete-reason.dto';

@ApiTags('Transactions')
@ApiSecurity('ApiKey')
@ApiBearerAuth('JWT')
@Controller('transactions')
@SkipThrottle({ strict: true })
@UseGuards(DualAuthGuard, RolesGuard)
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post()
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  @ApiOperation({ summary: 'Record a new cash flow transaction' })
  @ApiResponse({ status: 201, description: 'Transaction recorded.' })
  create(@Req() req: any, @Body() dto: CreateTransactionDto) {
    return this.transactionsService.create(
      req.appInfo.id,
      dto,
      req.user?.id,
      req.ip,
    );
  }

  /* before Gemini update....
  @Get()
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  @ApiOperation({
    summary: 'Get cash flow history with summary (Owner/Admin only)',
  })
  @ApiResponse({ status: 200, description: 'Transactions retrieved.' })
  findAll(
    @Req() req: any,
    @Query() pagination: PaginationDto,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('type') type?: string,
  ) {
    return this.transactionsService.findAll(
      req.appInfo.id,
      pagination,
      startDate,
      endDate,
      type,
    );
  } */

  @Get()
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  @ApiOperation({
    summary:
      'Get cash flow history with summary (Staff sees only their own entries)',
  })
  @ApiResponse({ status: 200, description: 'Transactions retrieved.' })
  findAll(
    @Req() req: any,
    @Query() query: GetTransactionsDto, // <--- Ubah bagian ini
  ) {
    return this.transactionsService.findAll(
      req.appInfo.id,
      query, // query ini otomatis mewarisi page & limit dari PaginationDto
      query.startDate,
      query.endDate,
      query.type,
      query.category,
      query.search,
      req.user?.id,
      req.user?.role,
    );
  }

  @Patch(':id/pay')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  @ApiOperation({ summary: 'Mark an unpaid transaction as paid' })
  markAsPaid(@Req() req: any, @Param('id') id: string) {
    return this.transactionsService.markAsPaid(
      req.appInfo.id,
      id,
      req.user?.id,
      req.ip,
    );
  }

  @Get(':id')
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN, APP_ROLES.STAFF)
  findOne(@Req() req: any, @Param('id') id: string) {
    return this.transactionsService.findOne(req.appInfo.id, id);
  }

  @Delete(':id')
  @Roles(APP_ROLES.OWNER, APP_ROLES.ADMIN)
  @ApiOperation({
    summary: 'Soft-delete a transaction (excluded from all reports)',
  })
  delete(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: DeleteReasonDto,
  ) {
    return this.transactionsService.delete(
      req.appInfo.id,
      id,
      dto?.reason,
      req.user?.id,
      req.ip,
    );
  }
}
