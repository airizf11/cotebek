// cotebek/src/app.module.ts
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { AppsModule } from './apps/apps.module';
import { AuthModule } from './auth/auth.module';
import { TransactionsModule } from './transactions/transactions.module';
import { OrdersModule } from './orders/orders.module';
import { ReportsModule } from './reports/reports.module';
import { ItemsModule } from './items/items.module';
import { UsersModule } from './users/users.module';
import { CustomersModule } from './customers/customers.module';
import { AppSettingsModule } from './app-settings/app-settings.module';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { envValidationSchema } from './common/config/env.validation';
import { ConfigModule } from '@nestjs/config';
import { PromosModule } from './promos/promos.module';
import { ScheduleModule } from '@nestjs/schedule';
import { AuditLogsModule } from './common/audit-logs.module';
import { TeamMembersModule } from './team-members/team-members.module';
import { RawMaterialsModule } from './raw-materials/raw-materials.module';
import { AttachmentsModule } from './attachments/attachments.module';
import { TrackingWordsModule } from './common/tracking-words.module';
import { AppSubmissionsModule } from './app-submissions/app-submissions.module';
import { HealthModule } from './health/health.module';
import { ApiKeysModule } from './api-keys/api-keys.module';
import { RoleMapModule } from './admin-tools/role-map.module';
import { AssetsModule } from './assets/assets.module';
import { PlatformStatsModule } from './platform-stats/platform-stats.module';
import { NotificationChannelsModule } from './notification-channels/notification-channels.module';
import { AgentModule } from './agent/agent.module';
import { CashClosingsModule } from './cash-closings/cash-closings.module';
import { ProductFeedbackModule } from './product-feedback/product-feedback.module';
import { AgentWhatsappModule } from './agent/agent-whatsapp.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true, // no need to import in every module
      validationSchema: envValidationSchema,
      validationOptions: {
        abortEarly: false, // show ALL missing vars, not just first
      },
    }),
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 30_000, // 30 seconds window
        limit: 3100, // 3100 requests per window (global)
      },
      {
        name: 'strict',
        ttl: 30_000,
        limit: 30, // 15 requests per window (for sensitive endpoints)
      },
    ]),
    ScheduleModule.forRoot(),
    DatabaseModule,
    AppsModule,
    AuthModule,
    TransactionsModule,
    OrdersModule,
    ReportsModule,
    ItemsModule,
    UsersModule,
    CustomersModule,
    AppSettingsModule,
    PromosModule,
    AuditLogsModule,
    TeamMembersModule,
    RawMaterialsModule,
    AttachmentsModule,
    TrackingWordsModule,
    AppSubmissionsModule,
    HealthModule,
    ApiKeysModule,
    RoleMapModule,
    AssetsModule,
    PlatformStatsModule,
    NotificationChannelsModule,
    AgentModule,
    CashClosingsModule,
    ProductFeedbackModule,
    AgentWhatsappModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    /* {
      provide: APP_GUARD,
      useClass: RolesGuard,
    }, */
  ],
})
export class AppModule {}
