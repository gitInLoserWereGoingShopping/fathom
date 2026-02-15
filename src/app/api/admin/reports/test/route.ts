import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAdminSecretValid } from "@/lib/admin";

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const secret = searchParams.get("secret");

  if (!isAdminSecretValid(secret)) {
    return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  }

  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { ok: false, message: "Not available in production." },
      { status: 403 },
    );
  }

  const explanation = await prisma.explanation.findFirst({
    orderBy: { createdAt: "desc" },
  });

  if (!explanation) {
    return NextResponse.json(
      { ok: false, message: "No explanation available to attach report." },
      { status: 400 },
    );
  }

  const report = await prisma.report.create({
    data: {
      explanationId: explanation.id,
      category: "unsafe",
      reason: "Test report (dev).",
      status: "open",
    },
  });

  return NextResponse.json({ ok: true, reportId: report.id });
}
