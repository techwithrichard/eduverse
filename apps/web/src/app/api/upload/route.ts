import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

const ALLOWED_MIMES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "text/plain",
  "text/csv",
];

const MAX_SIZE = 15 * 1024 * 1024; // 15MB

/**
 * POST /api/upload — upload a file for assignment submission (student)
 * FormData: { file: File }
 * Returns { url, name, mime } for use in submit body (attachmentUrl, attachmentName, attachmentMime).
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }
  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: "File too large (max 15MB)" }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "Empty file" }, { status: 400 });
  }
  const mime = file.type || "application/octet-stream";
  if (!ALLOWED_MIMES.includes(mime) && !mime.startsWith("image/")) {
    return NextResponse.json(
      { error: "File type not allowed. Use PDF, Word, Excel, images, or text." },
      { status: 400 }
    );
  }

  const ext = path.extname(file.name) || "";
  const base = path.basename(file.name, ext).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80);
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const filename = `${base}-${unique}${ext}`;

  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  const filePath = path.join(dir, filename);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, buffer);

  const url = `/uploads/${filename}`;
  return NextResponse.json({
    url,
    name: file.name,
    mime: file.type || null,
  });
}
