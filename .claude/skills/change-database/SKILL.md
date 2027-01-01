---
name: change-database
description: Change the PostgreSQL schema of this project safely with a Drizzle migration. Use for new tables, columns, checks, indexes, or enum values.
---

# Change the database

1. Edit `apps/api/src/db/schema.ts`. A table with personal data has:
   - `ownerId`, and an index that starts with it
   - foreign keys with `owner_id` to other owned tables
   - checks for the rules between its columns
   - `createdAt` and `updatedAt`
2. Create the migration: `npm run db:generate -- --name describe_the_change`
3. Read the SQL in `apps/api/drizzle`. Existing rows must survive: a new required column needs a default or a step that fills it. A new enum value cannot be used in the same migration, nor in another one that is applied in the same run, because all pending migrations share one transaction. The tests may not show this. Dropping or renaming data needs the yes of the owner.
4. Never edit a committed migration. An uncommitted one can be deleted with its snapshot and its line in `meta/_journal.json`, and created again.
5. Add a new owned table to `apps/api/src/export/exported-tables.ts`, after the tables it refers to. When a field changes its meaning or goes away, raise the version of the file (ADR 0015) and keep older files readable. A new field needs a default or may be null, so that older files can be restored (ADR 0021). Give the new column a value in the `seed` of `apps/api/test/import.e2e-spec.ts`, otherwise that test fails. A column of a new type needs a rule in `ruleOfType` of `import.schemas.ts`, otherwise the API does not start.
6. Run `npm test`. It applies all migrations to a new `plms_test`.
7. `npm run db:migrate` applies it to `plms`, the real data of the owner. Run it only after the tests pass. When the migration changes or removes existing data, make a backup first:

   ```bash
   docker compose exec -T postgres pg_dump -U plms --format=custom plms > ../plms-before.dump
   ```

   Use a shell that keeps binary output, such as Git Bash, and keep the file outside the repository.
