import { prisma } from "../src/lib/db";

async function run() {
  const users = await prisma.user.findMany({
    where: { role: 'candidate' },
    include: { profile: true }
  });
  console.log(JSON.stringify(users.map(u => ({ 
    name: u.name, 
    githubUsername: u.profile?.githubUsername, 
    stars: u.profile?.stars,
    repoCount: u.profile?.repoCount
  })), null, 2));
}
run();
