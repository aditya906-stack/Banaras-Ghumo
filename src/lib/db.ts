import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient()

// Always cache the Prisma Client to avoid exhausting DB connections on serverless
// (e.g. Vercel) where hot-reload / many cold starts would spawn many clients.
globalForPrisma.prisma = db

// With PostgreSQL (Neon) tables are created via `prisma db push` / migrations.
// No runtime table creation is needed (unlike the old SQLite /tmp fallback).
// Kept as a no-op so all API routes that call `await ensureDb()` keep working.
let dbEnsured = false
export async function ensureDb() {
  if (dbEnsured) return
  dbEnsured = true
}
