import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { CheckoutError } from "@/lib/checkout";
import { UploadError } from "@/lib/uploads";

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code?: string,
    public details?: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function okResponse<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function handleApiError(error: unknown) {
  if (error instanceof CheckoutError) {
    return NextResponse.json(
      {
        success: false,
        code: error.code,
        error: error.message,
        details: error.details,
      },
      { status: error.statusCode }
    );
  }

  if (error instanceof UploadError) {
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: error.statusCode }
    );
  }

  if (error instanceof ApiError) {
    return NextResponse.json(
      {
        success: false,
        code: error.code,
        error: error.message,
        details: error.details,
      },
      { status: error.statusCode }
    );
  }

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    return NextResponse.json(
      {
        success: false,
        error: firstIssue?.message || "Validasi input gagal",
        details: error.issues,
      },
      { status: 400 }
    );
  }

  if (
    error instanceof Error &&
    error.name === "PrismaClientInitializationError"
  ) {
    console.error("Database connection error:", error.message);
    return NextResponse.json(
      {
        success: false,
        error: "Database belum terhubung. Pastikan PostgreSQL berjalan (npm run db:up).",
      },
      { status: 503 }
    );
  }

  console.error("Unexpected API error:", error);
  return NextResponse.json(
    {
      success: false,
      error: "Terjadi kesalahan pada server. Silakan coba lagi.",
    },
    { status: 500 }
  );
}
