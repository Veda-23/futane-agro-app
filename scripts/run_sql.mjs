import { execFile } from 'child_process';

const PSQL_EXE = 'C:\\Users\\Vedant\\pgsql\\bin\\psql.exe';
const DB_HOST = 'localhost';
const DB_PORT = '5432';
const DB_USER = 'postgres';
const DB_PASS = 'Vedant';
const DB_NAME = process.argv[2] || 'futane_erp_uat';
const SQL = process.argv[3] || 'SELECT current_database(), current_user, version();';

const env = { ...process.env, PGPASSWORD: DB_PASS };
const args = [
  '-U', DB_USER,
  '-h', DB_HOST,
  '-p', DB_PORT,
  '-d', DB_NAME,
  '-c', SQL
];

execFile(PSQL_EXE, args, { env }, (err, stdout, stderr) => {
  if (err) {
    console.error('ERROR:', stderr || err.message);
    process.exit(1);
  }
  console.log(stdout);
});
