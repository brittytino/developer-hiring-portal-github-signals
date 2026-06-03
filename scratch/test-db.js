const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  try {
    const users = await prisma.user.findMany({
      where: { role: 'candidate' },
      include: { profile: true }
    });
    
    const data = users.map(u => ({ 
      name: u.name, 
      githubUsername: u.profile?.githubUsername, 
      stars: u.profile?.stars, 
      repos: u.profile?.repoCount,
      followers: u.profile?.followers
    }));
    
    console.log(JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
