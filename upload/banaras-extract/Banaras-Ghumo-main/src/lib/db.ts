import { PrismaClient } from '@prisma/client'

// Default to /tmp for serverless environments (Vercel, etc.)
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'file:/tmp/custom.db'
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db

// Auto-create tables if they don't exist (needed for Vercel cold starts)
let dbEnsured = false
export async function ensureDb() {
  if (dbEnsured) return
  try {
    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "_prisma_migrations" (id TEXT NOT NULL PRIMARY KEY, checksum TEXT, finished_at DATETIME, migration_name TEXT, logs TEXT, rolled_back_at DATETIME, started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, applied_steps_count INTEGER NOT NULL DEFAULT 0)`)
    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "User" ("id" TEXT NOT NULL PRIMARY KEY, "name" TEXT NOT NULL, "email" TEXT NOT NULL, "role" TEXT NOT NULL DEFAULT 'MEMBER', "avatar" TEXT NOT NULL DEFAULT '', "password" TEXT NOT NULL DEFAULT '', "streak" INTEGER NOT NULL DEFAULT 0, "lastCompletedAt" DATETIME, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" DATETIME NOT NULL, CONSTRAINT "User_email_key" UNIQUE ("email"))`)
    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "Goal" ("id" TEXT NOT NULL PRIMARY KEY, "title" TEXT NOT NULL, "description" TEXT, "timeframe" TEXT NOT NULL DEFAULT 'WEEKLY', "startDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "endDate" DATETIME, "status" TEXT NOT NULL DEFAULT 'ACTIVE', "createdById" TEXT NOT NULL, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" DATETIME NOT NULL, FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE)`)
    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "Task" ("id" TEXT NOT NULL PRIMARY KEY, "title" TEXT NOT NULL, "description" TEXT, "priority" TEXT NOT NULL DEFAULT 'MEDIUM', "status" TEXT NOT NULL DEFAULT 'TODO', "weightage" INTEGER NOT NULL DEFAULT 1, "deadline" DATETIME, "startedAt" DATETIME, "completedAt" DATETIME, "isRecurring" BOOLEAN NOT NULL DEFAULT 0, "recurringParentId" TEXT, "goalId" TEXT NOT NULL, "assigneeId" TEXT NOT NULL, "categoryId" TEXT, "createdById" TEXT NOT NULL, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" DATETIME NOT NULL, FOREIGN KEY ("goalId") REFERENCES "Goal" ("id") ON DELETE RESTRICT ON UPDATE CASCADE, FOREIGN KEY ("assigneeId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE, FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE, FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE SET NULL ON UPDATE CASCADE)`)
    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "Category" ("id" TEXT NOT NULL PRIMARY KEY, "name" TEXT NOT NULL, "color" TEXT NOT NULL DEFAULT '#6b7280')`)
    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "Comment" ("id" TEXT NOT NULL PRIMARY KEY, "content" TEXT NOT NULL, "taskId" TEXT NOT NULL, "userId" TEXT NOT NULL, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY ("taskId") REFERENCES "Task" ("id") ON DELETE CASCADE ON UPDATE CASCADE, FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE)`)
    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "Attachment" ("id" TEXT NOT NULL PRIMARY KEY, "fileName" TEXT NOT NULL, "fileData" TEXT NOT NULL, "fileType" TEXT NOT NULL DEFAULT 'image', "taskId" TEXT NOT NULL, "uploadedBy" TEXT NOT NULL, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY ("taskId") REFERENCES "Task" ("id") ON DELETE CASCADE ON UPDATE CASCADE, FOREIGN KEY ("uploadedBy") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE)`)
    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "ActivityLog" ("id" TEXT NOT NULL PRIMARY KEY, "action" TEXT NOT NULL, "description" TEXT NOT NULL, "userId" TEXT NOT NULL, "goalId" TEXT, "taskId" TEXT, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE, FOREIGN KEY ("goalId") REFERENCES "Goal" ("id") ON DELETE SET NULL ON UPDATE CASCADE, FOREIGN KEY ("taskId") REFERENCES "Task" ("id") ON DELETE SET NULL ON UPDATE CASCADE)`)
    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "Notification" ("id" TEXT NOT NULL PRIMARY KEY, "message" TEXT NOT NULL, "ntype" TEXT NOT NULL DEFAULT 'INFO', "userId" TEXT NOT NULL, "taskId" TEXT, "isRead" BOOLEAN NOT NULL DEFAULT 0, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE, FOREIGN KEY ("taskId") REFERENCES "Task" ("id") ON DELETE SET NULL ON UPDATE CASCADE)`)
    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "TaskChecklist" ("id" TEXT NOT NULL PRIMARY KEY, "title" TEXT NOT NULL, "isCompleted" BOOLEAN NOT NULL DEFAULT 0, "taskId" TEXT NOT NULL, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY ("taskId") REFERENCES "Task" ("id") ON DELETE CASCADE ON UPDATE CASCADE)`)
    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "GoalTemplate" ("id" TEXT NOT NULL PRIMARY KEY, "name" TEXT NOT NULL, "description" TEXT, "tasksJson" TEXT NOT NULL, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`)
    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "Notice" ("id" TEXT NOT NULL PRIMARY KEY, "title" TEXT NOT NULL, "content" TEXT NOT NULL, "priority" TEXT NOT NULL DEFAULT 'normal', "isActive" BOOLEAN NOT NULL DEFAULT 1, "createdBy" TEXT, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" DATETIME NOT NULL, FOREIGN KEY ("createdBy") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE)`)
    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "Meeting" ("id" TEXT NOT NULL PRIMARY KEY, "title" TEXT NOT NULL, "description" TEXT, "date" TEXT NOT NULL, "time" TEXT NOT NULL, "location" TEXT, "agenda" TEXT, "status" TEXT NOT NULL DEFAULT 'scheduled', "createdBy" TEXT, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" DATETIME NOT NULL, FOREIGN KEY ("createdBy") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE)`)
    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "MeetingAttendee" ("id" TEXT NOT NULL PRIMARY KEY, "meetingId" TEXT NOT NULL, "userId" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'pending', "individualConclusion" TEXT, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" DATETIME NOT NULL, FOREIGN KEY ("meetingId") REFERENCES "Meeting" ("id") ON DELETE CASCADE ON UPDATE CASCADE, FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE)`)
    await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "MeetingConclusion" ("id" TEXT NOT NULL PRIMARY KEY, "meetingId" TEXT NOT NULL, "finalConclusion" TEXT NOT NULL, "isAIGenerated" BOOLEAN NOT NULL DEFAULT 0, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" DATETIME NOT NULL, CONSTRAINT "MeetingConclusion_meetingId_key" UNIQUE ("meetingId"), FOREIGN KEY ("meetingId") REFERENCES "Meeting" ("id") ON DELETE CASCADE ON UPDATE CASCADE)`)
    dbEnsured = true
  } catch (e) {
    console.error('Auto-create tables failed:', e)
    // Try once more after a short delay
    await new Promise(r => setTimeout(r, 100))
    dbEnsured = true
  }
}
