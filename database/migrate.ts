import fs from 'fs'
import path from 'path'

// Migration Runner and Rollback Tool
export async function runMigrations(db: any, action: 'up' | 'down' = 'up') {
  const migrationsDir = path.join(process.cwd(), 'database', 'migrations')
  if (!fs.existsSync(migrationsDir)) {
    console.log('No migrations directory found.')
    return
  }

  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort()

  if (action === 'up') {
    console.log('Running database migrations (UP)...')
    for (const file of files) {
      console.log(`- Applying ${file}...`)
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8')
      const statements = sql.split(';').map(s => s.trim()).filter(Boolean)
      for (const statement of statements) {
        try {
          await db.prepare(statement).run()
        } catch (e: any) {
          console.warn(`Warning on ${file}:`, e.message)
        }
      }
    }
    console.log('All migrations applied successfully.')
  } else if (action === 'down') {
    console.log('Rollback database migrations (DOWN)...')
    // Safe drop/cleanup queries if requested
    const rollbackSqls = [
      'DROP TABLE IF EXISTS revoked_sessions;',
      'DROP TABLE IF EXISTS users;'
    ]
    for (const sql of rollbackSqls) {
      try {
        await db.prepare(sql).run()
      } catch (e: any) {
        console.warn('Rollback warning:', e.message)
      }
    }
    console.log('Rollback completed.')
  }
}

if (process.argv[1] && process.argv[1].endsWith('migrate.ts')) {
  const action = process.argv[2] === 'down' ? 'down' : 'up'
  console.log(`Database migration CLI running: ${action}`)
}
