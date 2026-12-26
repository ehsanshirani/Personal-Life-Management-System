export const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ??
  'postgresql://plms:plms_dev@localhost:5442/plms_test';
