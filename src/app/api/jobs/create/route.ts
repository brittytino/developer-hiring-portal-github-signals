import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { uploadToCloudinary } from "@/lib/cloudinary";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const title = formData.get("title") as string;
    const company = formData.get("company") as string;
    const description = formData.get("description") as string;
    const location = formData.get("location") as string;
    const salary = formData.get("salary") as string;
    const workType = formData.get("workType") as string;
    const difficulty = formData.get("difficulty") as string;
    const isRemote = formData.get("isRemote") === "true";
    const requirements = JSON.parse(formData.get("requirements") as string);
    const skills = JSON.parse(formData.get("skills") as string);
    const logoFile = formData.get("logo") as File | null;

    if (!title || !company || !description) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Upload logo to Cloudinary if provided
    let logoUrl = null;
    if (logoFile) {
      const buffer = await logoFile.arrayBuffer();
      const result = await uploadToCloudinary(Buffer.from(buffer), "job_logos");
      logoUrl = result.secure_url;
    }

    // Create the job
    const slug = `${company.toLowerCase().replace(/\s+/g, "-")}-${title.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`;
    const job = await prisma.job.create({
      data: {
        slug,
        title,
        company,
        logoUrl,
        description,
        location,
        salary,
        workType: (workType || "full_time") as any,
        difficulty: (difficulty || "mid") as any,
        isRemote,
        requirements: Array.isArray(requirements) ? requirements : [],
        skills: Array.isArray(skills) ? skills : [],
        postedById: session.user.id,
        status: "live",
      },
    });

    return NextResponse.json(job, { status: 201 });
  } catch (error: any) {
    console.error("Job creation error:", error);
    return NextResponse.json({ error: error.message || "Failed to create job" }, { status: 500 });
  }
}
