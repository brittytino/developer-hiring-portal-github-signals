import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/x-pdf",
  "application/octet-stream",
];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export async function uploadResume(file: File): Promise<string> {
  const fileName = file.name?.toLowerCase() ?? "";
  const isPdfName = fileName.endsWith(".pdf");
  const hasAllowedType = ALLOWED_MIME_TYPES.includes(file.type);
  if (!hasAllowedType || (!isPdfName && file.type === "application/octet-stream")) {
    throw new Error("Invalid file type. Only PDF allowed.");
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error("File too large. Maximum size is 5MB.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "resumes",
        resource_type: "raw",
        access_mode: "public",
        type: "upload",
        allowed_formats: ["pdf"],
        max_bytes: MAX_FILE_SIZE_BYTES,
      },
      (error, result) => {
        if (error) return reject(new Error(error.message));
        if (!result?.secure_url)
          return reject(new Error("Upload failed: no URL returned"));
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
}

export async function uploadToCloudinary(
  buffer: Buffer,
  folder: string
): Promise<{ secure_url: string }> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: folder,
        resource_type: "auto",
        access_mode: "public",
        type: "upload",
      },
      (error, result) => {
        if (error) return reject(new Error(error.message));
        if (!result?.secure_url)
          return reject(new Error("Upload failed: no URL returned"));
        resolve({ secure_url: result.secure_url });
      }
    );
    stream.end(buffer);
  });
}
