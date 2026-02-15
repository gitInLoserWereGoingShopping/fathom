import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getClientIp } from "@/lib/request";
import { checkRateLimit } from "@/lib/rate-limit";
import { applySessionCookie, ensureSessionId } from "@/lib/session";

const SignalSchema = z.object({
  explanationId: z.string().min(1),
  variantId: z.string().min(1).optional(),
  signalType: z.enum(["helpful"]),
});

export async function POST(request: Request) {
  const session = ensureSessionId(request);
  const clientIp = getClientIp(request);
  const limiterKey = session.id ? `session:${session.id}` : `ip:${clientIp}`;
  const rateLimit = checkRateLimit({
    key: `signal:${limiterKey}`,
    limit: 5,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    const response = NextResponse.json(
      { ok: false, message: "Too many requests. Please try again shortly." },
      { status: 429 },
    );
    return applySessionCookie(response, session);
  }

  const body = await request.json().catch(() => null);
  const parsed = SignalSchema.safeParse(body);

  if (!parsed.success) {
    const response = NextResponse.json(
      { ok: false, message: "Invalid signal." },
      { status: 400 },
    );
    return applySessionCookie(response, session);
  }

  const signalType = parsed.data.signalType;
  const variantId = parsed.data.variantId ?? null;
  const sessionId = session.id;

  const existingSignal = await prisma.signal.findFirst({
    where: {
      sessionId,
      explanationId: parsed.data.explanationId,
      variantId,
    },
  });

  if (existingSignal) {
    if (existingSignal.signalType !== signalType) {
      await prisma.signal.update({
        where: { id: existingSignal.id },
        data: { signalType },
      });

      if (variantId) {
        if (existingSignal.signalType === "helpful") {
          await prisma.explanationVariant.update({
            where: { id: variantId },
            data: { helpfulScore: { decrement: 1 } },
          });
        }
        if (signalType === "helpful") {
          await prisma.explanationVariant.update({
            where: { id: variantId },
            data: { helpfulScore: { increment: 1 } },
          });
        }
      }
    }

    const response = NextResponse.json({ ok: true, id: existingSignal.id });
    return applySessionCookie(response, session);
  }

  const signal = await prisma.signal.create({
    data: {
      sessionId,
      explanationId: parsed.data.explanationId,
      variantId,
      signalType,
    },
  });

  if (signalType === "helpful" && variantId) {
    await prisma.explanationVariant.update({
      where: { id: variantId },
      data: { helpfulScore: { increment: 1 } },
    });
  }

  const response = NextResponse.json({ ok: true, id: signal.id });
  return applySessionCookie(response, session);
}
