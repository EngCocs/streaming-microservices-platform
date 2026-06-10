SELECT 'CREATE DATABASE db_auth'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'db_auth')\gexec

SELECT 'CREATE DATABASE db_catalog'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'db_catalog')\gexec

SELECT 'CREATE DATABASE db_subscription'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'db_subscription')\gexec

SELECT 'CREATE DATABASE db_playback'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'db_playback')\gexec
