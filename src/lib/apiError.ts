import { NextResponse } from 'next/server';
import crypto from 'node:crypto';

export function sanitizedErrorResponse(
  status: number,
  code: string,
  publicMessage: string,
  err?: unknown,
  headers?: Record<string, string>,
  extraFields?: Record<string, unknown>
): NextResponse {
  const requestId = crypto.randomUUID().slice(0, 8);
  if (err !== undefined) {
    console.error(`[API:${code}:${requestId}]`, err instanceof Error ? err.message : String(err));
  }
  return NextResponse.json(
    {
      ...extraFields,
      error: publicMessage,
      code,
      requestId,
    },
    { status, headers }
  );
}
