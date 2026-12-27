-- Run in SQL Shell (psql) or pgAdmin 4 Query Tool connected as the `postgres` superuser.
-- IMPORTANT for pgAdmin Query Tool:
--   Execute Step 1 and Step 2 SEPARATELY (highlight one statement at a time and click Execute),
--   because PostgreSQL does not allow CREATE DATABASE inside a multi-statement transaction block.
-- Replace CHANGE_ME_TO_MATCH_DOT_ENV with the exact POSTGRES_PASSWORD from your .env file.

-- STEP 1: Create role (or update password if it already exists)
CREATE ROLE ignito_app WITH LOGIN PASSWORD 'CHANGE_ME_TO_MATCH_DOT_ENV';

-- STEP 2: Create database owned by ignito_app (run as its own single statement)
CREATE DATABASE ignito
  WITH OWNER = ignito_app
  ENCODING = 'UTF8'
  TEMPLATE = template0;

-- STEP 3: Connect to `ignito` (in pgAdmin Query Tool on `ignito`, or `\c ignito` in psql) and run:
ALTER DATABASE ignito OWNER TO ignito_app;
ALTER SCHEMA public OWNER TO ignito_app;
GRANT ALL PRIVILEGES ON DATABASE ignito TO ignito_app;
GRANT ALL PRIVILEGES ON SCHEMA public TO ignito_app;
