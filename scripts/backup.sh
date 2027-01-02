#!/bin/sh
# Saves the store's people, orders and pieces to one file.
#   DATABASE_URL='postgresql://…' sh scripts/backup.sh mite-backup.sql
# To restore: make a new Supabase project, apply supabase/migrations to it, then
#   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -1 -f mite-backup.sql
# The file holds customers' names, phone numbers and addresses: keep it private, never in this
# repository. Product photos aren't in it; they stay in Supabase Storage.
set -eu
: "${DATABASE_URL:?Set DATABASE_URL to the connection string from Supabase, Connect}"
umask 077
out=${1:?Say which file to write}
{
  # Rules that react to new rows stay quiet while old rows go back in.
  echo "set session_replication_role = replica;"
  ${PG_DUMP:-pg_dump} "$DATABASE_URL" --data-only --no-owner --no-privileges \
    -t auth.users -t auth.identities -t auth.mfa_factors -t 'public.*' \
    -t private.owners -t private.owner_codes -t private.emails -t private.navon_use
  echo "set session_replication_role = origin;"
} > "$out.part"
grep -q 'PostgreSQL database dump complete' "$out.part" || { echo "The backup stopped early" >&2; exit 1; }
mv "$out.part" "$out"
echo "Saved $out"
