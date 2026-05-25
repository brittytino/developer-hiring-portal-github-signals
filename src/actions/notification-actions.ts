"use server";

import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";

interface CreateNotificationParams {
  userId: string;
  type: string;
  title: string;
  message: string;
  jobId?: string;
  jobTitle?: string;
  company?: string;
}

export async function createApplicationNotification(
  params: CreateNotificationParams
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "Not authenticated" };
    }

    const notification = await prisma.notification.create({
      data: {
        userId: params.userId,
        type: params.type,
        title: params.title,
        message: params.message,
        jobId: params.jobId,
        jobTitle: params.jobTitle || null,
        company: params.company || null,
        isRead: false,
      },
    });

    return { success: true, notification };
  } catch (error) {
    console.error("Error creating notification:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create notification",
    };
  }
}

interface ApplicationStatusChangeParams {
  applicationId: string;
  newStatus:
    | "applied"
    | "reviewing"
    | "interview"
    | "offer"
    | "rejected";
}

export async function handleApplicationStatusChange(
  params: ApplicationStatusChangeParams
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "Not authenticated" };
    }

    // Fetch the application with related job and user info
    const application = await prisma.application.findUnique({
      where: { id: params.applicationId },
      include: { job: true, user: true },
    });

    if (!application) {
      return { success: false, error: "Application not found" };
    }

    // Map application status to notification type and message
    let notificationType = "";
    let notificationTitle = "";
    let notificationMessage = "";

    switch (params.newStatus) {
      case "interview":
        notificationType = "interview";
        notificationTitle = "Interview Scheduled";
        notificationMessage = `You have been shortlisted for an interview at ${application.job.company}. Check your email for more details.`;
        break;
      case "offer":
        notificationType = "selected";
        notificationTitle = "Congratulations! Offer Received";
        notificationMessage = `You have received an offer from ${application.job.company}! Review the details in your applications.`;
        break;
      case "rejected":
        notificationType = "rejected";
        notificationTitle = "Application Status Updated";
        notificationMessage = `Your application for ${application.job.title} at ${application.job.company} has been reviewed.`;
        break;
      case "reviewing":
        notificationType = "hiring_update";
        notificationTitle = "Application Under Review";
        notificationMessage = `Your application for ${application.job.title} is now under review by the hiring team.`;
        break;
      default:
        return { success: true, notification: null };
    }

    // Create the notification
    const notification = await prisma.notification.create({
      data: {
        userId: application.userId,
        type: notificationType,
        title: notificationTitle,
        message: notificationMessage,
        jobId: application.jobId,
        jobTitle: application.job.title,
        company: application.job.company,
        isRead: false,
      },
    });

    return { success: true, notification };
  } catch (error) {
    console.error("Error handling application status change:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to process status change",
    };
  }
}
