import { spawn } from 'node:child_process'

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      stdio: 'inherit',
      shell: process.platform === 'win32',
      ...opts,
    })

    child.on('exit', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`${cmd} ${args.join(' ')} exited with code ${code}`))
    })
  })
}

const env = {
  ...process.env,
  DATABASE_URL: process.env.DATABASE_URL ?? 'file:./prisma/dev.db',
  STORAGE_DRIVER: process.env.STORAGE_DRIVER ?? 'local',
  LOCAL_STORAGE_DIR: process.env.LOCAL_STORAGE_DIR ?? '.data/storage',
}

try {
  await run('node', ['scripts/select-prisma-schema.mjs', 'sqlite'], { env })
  await run('npx', ['prisma', 'db', 'push'], { env })
  await run('npx', ['prisma', 'generate'], { env })
  await run('npx', ['next', 'dev'], { env })
} catch (err) {
  console.error(err)
  process.exit(1)
}
