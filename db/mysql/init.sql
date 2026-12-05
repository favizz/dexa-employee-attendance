-- Runs once when the MySQL container starts on an empty volume.
-- Database-per-service: one database per microservice. Tables are created by each service's
-- TypeORM migrations (backend/apps/<service>/src/migrations) when the service starts.
CREATE DATABASE IF NOT EXISTS dexa_auth       CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS dexa_employee   CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS dexa_attendance CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'dexa'@'%' IDENTIFIED BY 'dexa_secret';
GRANT ALL PRIVILEGES ON dexa_auth.*       TO 'dexa'@'%';
GRANT ALL PRIVILEGES ON dexa_employee.*   TO 'dexa'@'%';
GRANT ALL PRIVILEGES ON dexa_attendance.* TO 'dexa'@'%';
