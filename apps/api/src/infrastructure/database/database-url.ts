/**
 * pg-connection-string currently treats sslmode=require as verify-full unless
 * libpq compatibility is explicitly enabled. Supabase connection strings use
 * the libpq meaning: encrypt the connection without requiring a custom CA.
 */
export function databaseUrlForPgAdapter(databaseUrl: string): string {
  const url = new URL(databaseUrl);
  if (url.searchParams.get('sslmode') === 'require' && !url.searchParams.has('uselibpqcompat')) {
    url.searchParams.set('uselibpqcompat', 'true');
  }
  return url.toString();
}
