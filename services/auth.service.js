const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const signInService = async ({ email, password, portal }) => {
  email = email.toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email }
  });

  if (!user) {
    throw new Error("Invalid email or password.");
  }

  // const isMatch = await bcrypt.compare(password, user.password);
  // if (!isMatch) {
  //   throw new Error("Invalid email or password.");
  // }
  if (password !== user.password) {
    throw new Error("Invalid email or password.");
  }

  return user;
};

module.exports = { signInService };