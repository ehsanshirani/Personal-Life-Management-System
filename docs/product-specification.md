# Personal Life Management System

> **Product Definition & Initial Product Specification**\
> Version: 0.1\
> Status: Initial product document\
> Goal: Turn the idea into an extensible personal product for managing life's affairs in one place

This document describes the goal, not the current state. What is built and what comes next is in [TODO.md](../TODO.md), and how it works is in [Architecture](architecture.md).

---

## 1. Product Introduction

**Personal Life Management System** is an integrated system for managing personal affairs. Its goal is to bring scattered information about money, tasks, events, occasions, reminders, and notes together in a single environment.

This product is not merely a to-do app or an expense tracker; it is a personal control center that helps the user see their current state, plan for the future, and not forget important commitments.

### Suggested tagline

**One place to manage your time, money, and life.**

### The problem the product solves

Personal information is usually spread across several tools:

- Expenses and income in Excel files or finance apps
- Tasks in task management tools
- Occasions and appointments in a calendar
- Payments and renewals in notes or messengers
- Important information in scattered files and notes

This fragmentation leaves the user without a complete view of their commitments, plans, and future state.

Personal Life Management System manages this information in independent but connected modules.

---

## 2. Vision and Product Principles

### Vision

Build a trustworthy personal system the user can rely on to manage their daily, financial, and time-related affairs.

### Product design principles

1. **Integration without excessive coupling:** Modules should be independent, but show related information in shared views.
2. **Fast data entry:** Adding an expense, task, or event should be simple and low-friction.
3. **Showing the future:** The product should not show only the past and today; future commitments and events should be visible too.
4. **Data accuracy:** Especially in financial calculations, dates, event recurrence, and reminders.
5. **User ownership of data:** Exporting, backing up, and restoring data should be possible.
6. **Incremental development:** The first version should be small and usable, with advanced capabilities added over time.
7. **Simple user interface:** The dashboard should not be cluttered, and information should be shown by priority and time.

---

## 3. Users and Initial Scope

At the start, the product is designed primarily for personal use; however, its structure should not make possible expansion to multiple users impossible.

The following are not yet final decisions and must be settled when implementation starts:

- Purely personal use or a public release in the future
- Support for multiple users and multiple workspaces
- Local, cloud, or hybrid storage
- Target countries for holidays and occasions

---

## 4. Core Modules

### 4.1. Dashboard

The dashboard is the product's main entry point and should provide a summary of the current state and the near future.

Suggested information:

- Balance and financial status summary
- Total income and expenses in the current period
- Today's tasks and overdue tasks
- Upcoming events and occasions
- Upcoming payments and financial commitments
- Important reminders
- Weekly or monthly summary

The dashboard should be extensible, but the first version does not need a complex widget customization system.

### 4.2. Finance

The goal of this module is to record and analyze personal cash flow.

#### Capabilities

- Recording income and expenses
- Categorizing transactions
- Managing bank accounts and wallets
- Transferring funds between accounts
- Managing debts and receivables
- Managing installments and financial commitments
- Monthly and per-category budgeting
- Recording recurring payments
- Income and expense reports
- Filtering by date, account, category, and transaction type
- Support for different currencies, if needed
- Adding descriptions and attachments to transactions

#### Reports

- Income in the selected period
- Expenses in the selected period
- Net balance
- Expenses by category
- Monthly comparison
- Future financial commitments
- Planned budget versus actual spending

#### Important rules

- Amount, transaction type, and currency must be stored explicitly and unambiguously.
- Transfers between accounts owned by the user must not be counted as income or expense.
- Deleted or corrected transactions must be reflected properly in calculations and reports.
- Financial calculations must be performed on the server or in a reliable domain layer; core logic must not depend solely on the user interface.

### 4.3. Tasks

This module is for managing personal tasks and tracking their completion.

#### Capabilities

- Creating, editing, and deleting tasks
- Task status: not done, in progress, done, and canceled
- Prioritization
- Start date and due date
- Checklists and subtasks
- Descriptions and notes
- Tags and categories
- Recurring tasks
- Filtering today's, future, overdue, and completed tasks
- Linking a task to a project or event, if needed

In the first version, task management should be simple and fast. Complex project management capabilities are not a priority.

### 4.4. Calendar

The calendar is one of the product's central parts and should provide a single view of time and events.

#### Views

- Daily
- Weekly
- Monthly
- Yearly
- Event list (Agenda)

#### Calendar systems

- Solar Hijri (Jalali)
- Gregorian
- Lunar Hijri

The user should be able to choose the default calendar and also see the equivalent date when needed.

#### Time range

The calendar must cover the computed information and data needed for at least the **next ten years**. Preferably, the calendar engine should not be limited to a fixed range and should be able to compute years outside it as well.

#### Calendar requirements

- Correct calculation of the day of the week
- Leap year support in the relevant calendars
- Accurate date conversion between calendars
- Displaying official holidays
- Displaying national, religious, and international occasions based on the selected region
- Displaying the events, tasks, and payments related to each day
- Filtering the types of items displayed
- Creating personal events
- Repeating events

#### Data approach

It is not necessary to store every day of the next ten years as separate records in the database.

Suggested approach:

1. Calendar dates and days are computed with a reliable library or engine.
2. Occasions and holidays are kept in independent, updatable, versioned datasets.
3. The user's personal events are stored in the database.
4. The region, country, and calendar type are specified for location-dependent data.
5. The source and last update date of holiday and occasion data are specified.

**Note:** Lunar holidays and occasions may differ by country, authority, or official announcement. Therefore, not all lunar occasions should be assumed certain without specifying a source.

### 4.5. Events & Reminders

This module is for dates that matter and must not be forgotten.

#### Examples

- Birthdays
- Anniversaries
- Contract renewals
- Insurance expiry
- Debt due dates
- Installment payments
- Subscription renewals
- Personal appointments
- Important work or family dates

#### Capabilities

- Title and description
- Date and time
- All-day events
- Yearly, monthly, weekly, or custom-pattern recurrence
- Setting a reminder time before the due time
- Multiple reminders for one event
- Setting the time zone
- Categories and tags
- Linking to a task or financial commitment

Reminders and events are separate concepts: an event can have several reminders, and a reminder must be attached to a specific source.

### 4.6. Notes

The notes module is for keeping quick, textual information.

#### Capabilities

- Creating and editing notes
- Title and text content
- Tagging
- Search
- Linking a note to a transaction, task, project, or event
- Pinning important notes

A complex editor and encyclopedic knowledge-base capabilities are not necessary in the first version.

### 4.7. Insights

This section turns data from the different modules into usable information.

#### Financial reports

- Income and expense trends
- Expenses by category
- Month-to-month comparison
- Budget versus actual spending
- Debts and future payments

#### Productivity reports

- Number of completed tasks
- Overdue tasks
- Task completion trend
- Task distribution by status or priority

#### Overview

- Important upcoming events
- Upcoming financial commitments
- Tasks with near due dates
- Monthly summary of personal affairs

Reports must be generated from real data and avoid showing unmeasurable or misleading metrics.

---

## 5. Core Capability: Unified Timeline

**Unified Timeline** is one of the product's key features.

In this view, items from different modules are displayed side by side in chronological order.

For example, a single day may contain:

- An installment payment
- An insurance renewal
- Completing a task
- A personal appointment
- Someone's birthday
- A reminder of a commitment

These items must be visually distinguishable by type, and the user should be able to filter each type.

### Design rules

- Every item must link to its original source.
- Changes to an item in its original module must be reflected in the Timeline.
- The Timeline must not merge financial data, tasks, and events into a single entity.
- Display of sensitive financial information must be controlled.
- Filtering by time range and item type is essential.

---

## 6. Quick Capture and Natural Language Input

To reduce data entry friction, a Quick Capture capability is proposed.

The user should be able to create a new item from a simple input:

- "I spent 2 million tomans on clothes."
- "Renew the car insurance on the 10th of Bahman."
- "Complete the project report tomorrow."

In the advanced version, the system can extract the input type, date, amount, and likely category.

### Limits and control

- Natural language input must first be presented to the user as a suggestion, rather than performing a financial operation or important change without confirmation.
- Ambiguous information must be confirmed with the user.
- Recording a financial transaction, deleting data, or creating an important commitment must not happen without explicit confirmation.
- AI must not be a core dependency of the product; all core operations must work without it.

---

## 7. User Experience (UX) Requirements

### User interface principles

- Simple, uncluttered, and practical design
- Support for Persian and right-to-left layout
- Support for Jalali and Gregorian dates
- Correct display of numbers, amounts, and currency
- Responsiveness for desktop, tablet, and mobile
- Quick access to adding an expense, task, or event
- Global search
- Understandable filtering and sorting
- Clear empty, error, and loading states

### Suggested navigation

- Dashboard
- Finance
- Tasks
- Calendar
- Events & Reminders
- Notes
- Insights
- Settings

### Quick add page

Provide a short path for creating frequent items:

- Add expense
- Add income
- Create task
- Create event
- Create note

---

## 8. Proposed Architecture and Technology

Initially, this project is best implemented as a **Modular Monolith**, not as microservices. The monolith is the NestJS backend; the web and mobile apps are its clients.

### Stack

| Layer          | Technology                                            |
| -------------- | ----------------------------------------------------- |
| Web            | Next.js + React + TypeScript                          |
| Mobile         | React Native (Expo) + TypeScript                      |
| Backend        | NestJS + TypeScript, shared by web and mobile         |
| Web UI         | Tailwind CSS with own components                      |
| Database       | PostgreSQL, accessed only by the backend              |
| ORM            | Drizzle                                               |
| Validation     | Zod                                                   |
| Data Fetching  | Server Components; changes go to the API with `fetch` |
| Local UI State | React State                                           |
| Charts         | Own components (web)                                  |
| Testing        | Vitest + Playwright                                   |
| Deployment     | Docker Compose on one server, with Caddy for HTTPS    |

Web, mobile, and backend were chosen by the product owner; see [ADR 0001](decisions/0001-shared-nestjs-backend.md). The reasons for the others are in the [decisions](decisions/README.md).

### Architecture principles

- Each module has a clear domain boundary.
- Business logic is separate from UI components.
- Input is validated at the system's boundaries.
- Financial calculations live in a testable domain layer.
- Calendar logic is independent of event and reminder logic.
- Database access goes through a defined layer.
- Unnecessary abstractions and premature complexity are avoided.
- APIs and data contracts are type-safe.

### Suggested domain structure

```text
apps/
  web/        Next.js frontend
  mobile/     React Native (Expo) app
  api/        NestJS backend
    src/
      finance/
      tasks/
      calendar/
      events/
      reminders/
      notes/
      insights/
```

This structure is only a suggested starting point and must be adapted to the project's actual structure.

---

## 9. Conceptual Data Model

The final model will be designed once the needs are clear. Initial conceptual entities:

| Entity          | Responsibility                   |
| --------------- | -------------------------------- |
| User            | Owner of the data                |
| Account         | Bank account or wallet           |
| Transaction     | Income, expense, or transfer     |
| Category        | Financial category               |
| Budget          | Budget for a period              |
| Debt            | Debt or receivable               |
| Installment     | Installment or scheduled payment |
| Task            | Task                             |
| Project         | Grouping of related tasks        |
| Event           | Personal event or occasion       |
| Reminder        | Reminder attached to a source    |
| Note            | Note                             |
| CalendarDataset | Holiday and occasion data        |
| Attachment      | Attached file, if needed         |

### Important relationships

- Every transaction is linked to an account and, if needed, a category.
- A transfer has two account sides and must not be counted as income or expense.
- Every task can be linked to a project.
- Every event can have several reminders.
- A reminder can be attached to an event, task, or financial commitment.
- A note can be related to several entity types; the relationship design must avoid unnecessary complexity.

### Date and time storage principles

- Timed events must be stored with the time zone taken into account.
- All-day events must be independent of an exact clock time.
- The canonical date and the display date must not be confused.
- Event recurrence must be stored as a defined rule, not by indiscriminately generating future records.
- Changing the time zone must not unintentionally shift all-day events.

---

## 10. Reminders and Scheduled Processing

To send reminders at the right time, showing a browser notification alone is not enough; the user may not be online at that moment.

Suggested solution:

1. Store the reminder's time and rule in the database
2. Scheduled processing on the server
3. Record the delivery status and its result
4. Prevent duplicate sending
5. Allow retries on temporary errors
6. Gradually support in-app notifications, Web Push, or other channels

In the first version, reminders can be shown inside the app, with external delivery infrastructure deferred to the next stage.

---

## 11. Security, Privacy, and Data Ownership

Financial and personal information is sensitive, so security must be part of the design from the beginning.

Requirements:

- Secure authentication if user accounts are used
- Server-side access control
- Validation of all inputs
- Protection of user data at the database and API levels
- No exposure of sensitive information in logs
- Regular backups
- Data export
- Restore from backup
- Secure management of secrets and environment variables
- Restricted access to attachments

Even if the product is single-user, it is better to define the data ownership boundary from the beginning so later expansion is not difficult.

---

## 12. Performance and Quality

### Performance

- Light initial load
- Avoiding turning every page into a Client Component
- Using Server Components for suitable parts
- Progressive loading of heavy reports and charts
- Server-side pagination or filtering for large data
- Preventing duplicate requests
- Purposeful use of caching according to the nature of the data
- Fast UI updates after user actions, where appropriate

### Reliability

- Financial operations must be reliable and testable.
- Recording a transfer must be atomic.
- Sensitive operations must be protected against duplicate submission.
- Reminder scheduling errors must be traceable.
- Backup and restore must be tested.

### Testing

- Unit tests for financial calculations and recurrence rules
- Date conversion and leap year tests
- Input validation tests
- Integration tests for database operations
- E2E tests for the main user flows
- Edge case tests such as time zone changes and all-day events

---

## 13. Development Roadmap

### Phase 1 --- Core Product

Goal: build a version that creates real value in daily use.

- Base project structure
- Initial dashboard
- Recording income and expenses
- Financial categories
- Accounts
- Task management
- Jalali and Gregorian calendar
- Creating basic events and reminders
- Showing important information on the dashboard

**Expected output:** A usable version for basic management of finances, tasks, and dates.

### Phase 2 --- Planning & Integration

- Recurring payments
- Debts, receivables, and installments
- Budgeting
- Occasions and holidays
- Lunar calendar
- Unified Timeline
- Notes
- Financial reports
- Multi-stage reminders

**Expected output:** Real integration between time, tasks, and finances.

### Phase 3 --- Intelligence

- Advanced Quick Capture
- Natural language input
- Expense category suggestions
- Cash flow forecasting
- Expense trend analysis
- Smart summary of upcoming plans
- Smart reminders based on configurable rules

**Expected output:** Less manual data entry and help with better decisions.

### Phase 4 --- Platform & Expansion

- PWA experience
- Multi-device sync
- Push notifications
- Advanced backup and restore
- Excel, CSV, and PDF export
- Integration with external services
- Multi-user support, if needed

**Expected output:** Turning the product into a complete, extensible personal platform.

---

## 14. Initial Version Scope (MVP)

To keep the first version from growing too large, it is suggested that the MVP include only the following:

### Must Have

- Simple dashboard
- Recording income and expenses
- Categorizing transactions
- Account management
- Task management
- Jalali and Gregorian calendar
- Creating personal events
- Basic reminders
- Showing upcoming tasks and events
- Persistent data storage

### Should Have

- Recurring transactions
- Future payments
- Official occasions
- Monthly report
- Practical filters
- Data export

### Later

- Full lunar calendar
- Advanced debt and installment management
- Full Unified Timeline
- Natural language input
- Smart analysis and forecasting
- Multi-device sync
- Integration with external services

---

## 15. Initial Acceptance Criteria

The first version is usable when:

1. The user can create, edit, and delete income and expenses.
2. The balance and reports are calculated correctly from transactions.
3. Transfers between accounts are not double-counted in income and expense reports.
4. The user can create a task and change its status.
5. The user can create a personal event with a specific date.
6. The calendar correctly shows weekdays and dates over the next ten years.
7. Jalali and Gregorian dates are converted correctly.
8. Recurring events are displayed according to their defined rule.
9. The dashboard shows upcoming tasks, events, and commitments.
10. Data is not lost after a refresh or signing in again.
11. Data can be exported or backed up.
12. The product's main flows are covered by automated tests.

---

## 16. Risks and Open Decisions

| Topic            | Decision                                                                                                  |
| ---------------- | --------------------------------------------------------------------------------------------------------- |
| Scope of use     | One user for now. All data belongs to a user, so more can be added                                        |
| Storage          | One PostgreSQL database behind the API ([ADR 0002](decisions/0002-postgresql-and-drizzle.md))             |
| Authentication   | Email and password, on several devices ([ADR 0007](decisions/0007-authentication.md))                     |
| Calendar region  | Iran ([ADR 0018](decisions/0018-holidays.md))                                                             |
| Occasions source | The official calendar of Iran, updated by hand each year ([ADR 0018](decisions/0018-holidays.md))         |
| Lunar calendar   | Published months, and an estimate after them ([ADR 0018](decisions/0018-holidays.md))                     |
| Currency         | Rial, shown as toman, and US dollar and euro ([ADR 0003](decisions/0003-money-and-transactions.md))       |
| Notifications    | In the app and Web Push ([ADR 0006](decisions/0006-reminders.md), [ADR 0022](decisions/0022-web-push.md)) |
| Files            | Open: whether attachments are needed                                                                      |
| Backup           | Daily on the server ([ADR 0009](decisions/0009-deployment.md)). Open: an automatic copy to another place  |

---

## 17. Development Decision Principles

- Before implementing each module, define its requirements and main flow.
- Review the existing structure and code first; avoid unnecessary rewrites.
- Changes should be small, incremental, and reviewable.
- Every capability must have clear acceptance criteria.
- Financial and calendar logic must be independent of the UI and have tests.
- AI capabilities are not a priority until the product's main flow is stable.
- Microservices, an event bus, and complex infrastructure should not be used at the start unless a real need arises.
- Important architectural decisions should be recorded.
- No destructive operation or data deletion should happen without explicit confirmation.

---

## 18. Definition of Product Success

The product is successful when the user, without constantly turning to several different tools, can:

- Understand their financial situation.
- Know what they need to do.
- See future commitments and payments.
- Not forget important occasions and dates.
- Manage their daily and monthly schedule.
- Trust the recorded information and export it.

**The product's ultimate principle:**

> Personal Life Management System should help the user have better control over their time, money, and personal commitments, rather than becoming a complex and time-consuming tool itself.
