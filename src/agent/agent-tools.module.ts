// cotebek/src/agent/agent-tools.module.ts
import { Module } from '@nestjs/common';
import { AppSettingsModule } from 'src/app-settings/app-settings.module';
import { CustomersModule } from 'src/customers/customers.module';
import { ReportsModule } from 'src/reports/reports.module';
import { AgentToolsService } from './agent-tools.service';
import { OrdersModule } from 'src/orders/orders.module';
import { TransactionsModule } from 'src/transactions/transactions.module';
import { AuditModule } from 'src/common/audit.module';

@Module({
  imports: [
    AppSettingsModule,
    CustomersModule,
    ReportsModule,
    OrdersModule,
    TransactionsModule,
    AuditModule,
  ],
  providers: [AgentToolsService],
  exports: [AgentToolsService],
})
export class AgentToolsModule {}
