import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  setSessionCookie,
  isSameOriginRequest,
  isHttpsRequest,
} from "@/lib/auth";
import { registerSchema } from "@/lib/validators";
import { ApiError, handleApiError, okResponse } from "@/lib/api-response";

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      throw new ApiError(403, "Origin tidak diizinkan");
    }

    const body = await request.json();
    const input = registerSchema.parse(body);

    const existing = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });

    if (existing) {
      throw new ApiError(409, "Email sudah terdaftar, silakan login");
    }

    const passwordHash = await hashPassword(input.password);
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    await setSessionCookie(
      {
        userId: user.id,
        email: user.email,
        name: user.name,
      },
      isHttpsRequest(request)
    );

    return okResponse({ user }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
