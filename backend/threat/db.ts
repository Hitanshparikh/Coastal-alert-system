import { SQLDatabase } from 'encore.dev/storage/sqldb';

export const threatDB = new SQLDatabase("threat", {
  migrations: "./migrations",
});
