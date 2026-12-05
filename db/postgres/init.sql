-- Runs once when the PostgreSQL container starts on an empty volume (POSTGRES_USER=dexa owns them).
-- Same layout as MySQL: one database per microservice, tables created by each service's migrations.
CREATE DATABASE dexa_auth;
CREATE DATABASE dexa_employee;
CREATE DATABASE dexa_attendance;
