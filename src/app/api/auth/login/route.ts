import { prisma } from "@/lib/prisma";
import {
  verifyPassword,
  setSessionCookie,
  isSameOriginRequest,
  isHttpsRequest,
} from "@/lib/auth";
import { loginSchema } from "@/lib/validators";
import { ApiError, handleApiError, okResponse } from "@/lib/api-response";

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      throw new ApiError(403, "Origin tidak diizinkan");
    }

    const body = await request.json();
    const input = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: input.email },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        stores: {
          orderBy: { createdAt: "asc" },
          take: 1,
          select: { id: true, slug: true, name: true },
        },
      },
    });

    if (!user) {
      throw new ApiError(401, "Email atau password salah");
    }

    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      throw new ApiError(401, "Email atau password salah");
    }

    await setSessionCookie(
      {
        userId: user.id,
        email: user.email,
        name: user.name,
      },
      isHttpsRequest(request)
    );

    return okResponse({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
      store: user.stores[0] ?? null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
