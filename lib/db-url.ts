/**
 * The MySQL connection string. Either set DATABASE_URL, e.g. mysql://user:password@host:3306/annamayi,
 * or set the parts separately (handy on hosts whose panel gives host / user / password / database fields):
 * DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME  (MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE also work).
 */
export function databaseUrl(env: Record<string, string | undefined> = process.env): string | null {
  if (env.DATABASE_URL) return env.DATABASE_URL;
  const host = env.DB_HOST || env.MYSQL_HOST;
  const user = env.DB_USER || env.DB_USERNAME || env.MYSQL_USER;
  const name = env.DB_NAME || env.DB_DATABASE || env.MYSQL_DATABASE;
  if (!host || !user || !name) return null;
  const pw = env.DB_PASSWORD ?? env.MYSQL_PASSWORD ?? "";
  const port = env.DB_PORT || env.MYSQL_PORT || "3306";
  return `mysql://${encodeURIComponent(user)}:${encodeURIComponent(pw)}@${host}:${port}/${encodeURIComponent(name)}`;
}
