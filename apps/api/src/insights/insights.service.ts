import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, count, eq, gte, inArray, lt, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { addDays, addMonths, monthsUntil } from '../calendar/dates.js';
import { toInstant } from '../calendar/time-zone.js';
import { tasks } from '../db/schema.js';
import { AccountsService } from '../finance/accounts.service.js';
import { PlannedService } from '../finance/planned.service.js';
import { forecast } from './forecast.js';
import type { CashFlow, TaskInsights } from './insights.schemas.js';
import { countByWeek, weeksUntil } from './task-weeks.js';

@Injectable()
export class InsightsService {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase,
    private readonly accounts: AccountsService,
    private readonly planned: PlannedService,
  ) {}

  async tasks(
    ownerId: string,
    { until, weeks: weekCount, timeZone }: TaskInsights,
  ) {
    const weeks = weeksUntil(until, weekCount);
    const startOf = (date: string) =>
      new Date(toInstant({ date, time: '00:00' }, timeZone));
    const [completed, open] = await Promise.all([
      this.db
        .select({ completedAt: tasks.completedAt, dueOn: tasks.dueOn })
        .from(tasks)
        .where(
          and(
            eq(tasks.ownerId, ownerId),
            gte(tasks.completedAt, startOf(weeks[0].from)),
            lt(tasks.completedAt, startOf(addDays(weeks[weekCount - 1].to, 1))),
          ),
        ),
      this.db
        .select({
          status: tasks.status,
          priority: tasks.priority,
          total: count(),
          overdue: sql<number>`(count(*) filter (where ${tasks.dueOn} < ${until}))::int`,
          undated: sql<number>`(count(*) filter (where ${tasks.dueOn} is null))::int`,
        })
        .from(tasks)
        .where(
          and(
            eq(tasks.ownerId, ownerId),
            inArray(tasks.status, ['todo', 'in_progress']),
          ),
        )
        .groupBy(tasks.status, tasks.priority),
    ]);

    const sum = (
      key: 'total' | 'overdue' | 'undated',
      isCounted: (group: (typeof open)[number]) => boolean = () => true,
    ) => open.filter(isCounted).reduce((total, group) => total + group[key], 0);
    return {
      weeks: countByWeek(weeks, completed, timeZone),
      open: {
        total: sum('total'),
        overdue: sum('overdue'),
        undated: sum('undated'),
        byStatus: {
          todo: sum('total', ({ status }) => status === 'todo'),
          in_progress: sum('total', ({ status }) => status === 'in_progress'),
        },
        byPriority: {
          high: sum('total', ({ priority }) => priority === 'high'),
          normal: sum('total', ({ priority }) => priority === 'normal'),
          low: sum('total', ({ priority }) => priority === 'low'),
        },
      },
    };
  }

  /** Computed from what is planned now. Nothing of a forecast is stored. */
  async cashFlow(ownerId: string, { from, months, calendar }: CashFlow) {
    const [accounts, plans] = await Promise.all([
      this.accounts.findAll(ownerId),
      this.planned.findAll(ownerId),
    ]);
    const lastMonth = addMonths(from, months - 1, calendar);
    return forecast({
      accounts,
      plans,
      from,
      months: monthsUntil(lastMonth, months, calendar),
    });
  }
}
