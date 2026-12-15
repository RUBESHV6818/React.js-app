import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { pool } from '../src/config/db.js';

const migrations = [
  { version: '002_attendance_platform', file: new URL('./migrations/002_attendance_platform.sql', import.meta.url) },
];

async function wasApplied(statement) {
  const column = statement.match(/^ALTER TABLE users ADD COLUMN (\w+)/i);
  if (column) {
    const [rows] = await pool.execute('SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name=? AND column_name=? LIMIT 1', ['users', column[1]]);
    return rows.length > 0;
  }
  const index = statement.match(/^ALTER TABLE users ADD (?:UNIQUE KEY|INDEX) (\w+)/i);
  if (index) {
    const [rows] = await pool.execute('SELECT 1 FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name=? AND index_name=? LIMIT 1', ['users', index[1]]);
    return rows.length > 0;
  }
  const constraint = statement.match(/^ALTER TABLE users ADD CONSTRAINT (\w+)/i);
  if (constraint) {
    const [rows] = await pool.execute('SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema=DATABASE() AND table_name=? AND constraint_name=? LIMIT 1', ['users', constraint[1]]);
    return rows.length > 0;
  }
  return false;
}

try {
  await pool.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(120) NOT NULL PRIMARY KEY,
    applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB`);

  for (const migration of migrations) {
    const [existing] = await pool.execute('SELECT version FROM schema_migrations WHERE version = ?', [migration.version]);
    if (existing.length) {
      console.log(`Migration ${migration.version} already applied.`);
      continue;
    }

    const sql = await readFile(migration.file, 'utf8');
    const statements = sql.split(';').map(statement => statement.replace(/^\s*--.*$/gm, '').trim()).filter(Boolean);
    for (const statement of statements) {
      if (await wasApplied(statement)) {
        console.log(`Already present, skipping: ${statement.slice(0, 68)}…`);
        continue;
      }
      await pool.query(statement);
    }
    await pool.execute('INSERT INTO schema_migrations (version) VALUES (?)', [migration.version]);
    console.log(`Applied migration ${migration.version}.`);
  }
} finally {
  await pool.end();
}
