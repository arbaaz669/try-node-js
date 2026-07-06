const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcrypt')

const prisma = new PrismaClient()

async function main() {
  const hashedPassword = await bcrypt.hash('admin123', 10)

  await prisma.user.create({
    data: {
      email: 'admin@gmail.com',
      password: hashedPassword,
      first_name: 'Admin',
      last_name: 'User',
      is_staff: true,
      is_active: true
    }
  })

  console.log("Seed completed 🚀")
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())