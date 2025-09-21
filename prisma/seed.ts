import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const passwordHash = await bcrypt.hash('admin123', 10)

  // Users
  await prisma.user.upsert({
    where: { email: 'admin@compteq.com' },
    update: {},
    create: {
      email: 'admin@compteq.com',
      name: 'Admin',
      role: 'ADMIN',
      password: passwordHash,
    },
  })

  await prisma.user.upsert({
    where: { email: 'user@compteq.com' },
    update: {},
    create: {
      email: 'user@compteq.com',
      name: 'User',
      role: 'USER',
      password: passwordHash,
    },
  })

  // Basic data for UI
  await prisma.organisation.upsert({
    where: { id: 'org_compteq' },
    update: {},
    create: { id: 'org_compteq', name: 'CompTeq Solutions', domain: 'compteq.com', sector: 'Tech' },
  })

  await prisma.organisation.upsert({
    where: { id: 'org_acme' },
    update: {},
    create: { id: 'org_acme', name: 'Acme Inc.', domain: 'acme.com', sector: 'Retail' },
  })

  console.log('Seed completed')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })


