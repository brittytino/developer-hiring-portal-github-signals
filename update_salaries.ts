import "dotenv/config";
import { prisma } from "./src/lib/db.ts";

async function main() {
  const jobs = await prisma.job.findMany({ where: { salary: { contains: "$" } } });
  for (const job of jobs) {
    if (job.salary) {
      const newSalary = job.salary.replace(/\$/g, "₹");
      await prisma.job.update({ where: { id: job.id }, data: { salary: newSalary } });
    }
  }
  console.log(`Updated ${jobs.length} jobs.`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
