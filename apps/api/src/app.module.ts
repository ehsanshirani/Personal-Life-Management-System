import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { AuthModule } from './auth/auth.module.js';
import { envSchema } from './config/env.js';
import { DatabaseModule } from './db/database.module.js';
import { EventsModule } from './events/events.module.js';
import { ExportModule } from './export/export.module.js';
import { FinanceModule } from './finance/finance.module.js';
import { HealthModule } from './health/health.module.js';
import { InsightsModule } from './insights/insights.module.js';
import { NotesModule } from './notes/notes.module.js';
import { PushModule } from './push/push.module.js';
import { RemindersModule } from './reminders/reminders.module.js';
import { SearchModule } from './search/search.module.js';
import { InvalidTextFilter } from './shared/invalid-text.filter.js';
import { TasksModule } from './tasks/tasks.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validationSchema: envSchema }),
    DatabaseModule,
    AuthModule,
    HealthModule,
    FinanceModule,
    TasksModule,
    EventsModule,
    RemindersModule,
    PushModule,
    NotesModule,
    InsightsModule,
    SearchModule,
    ExportModule,
  ],
  providers: [
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
    { provide: APP_FILTER, useClass: InvalidTextFilter },
  ],
})
export class AppModule {}
