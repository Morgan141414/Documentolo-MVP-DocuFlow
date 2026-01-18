import fs from 'node:fs/promises'
import path from 'node:path'

const target = process.argv[2]

if (!target || !['postgres', 'sqlite'].includes(target)) {
  console.error('Usage: node scripts/select-prisma-schema.mjs <postgres|sqlite>')
  process.exit(1)
}

const root = process.cwd()
const schemaDir = path.join(root, 'prisma')
const from = path.join(schemaDir, `schema.${target}.prisma`)
const to = path.join(schemaDir, 'schema.prisma')

await fs.copyFile(from, to)
console.log(`Prisma schema selected: ${target}`)
