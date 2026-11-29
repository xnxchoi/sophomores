import { phoneVerificationResponse } from '@/lib/phone-verification/server/runtime';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
/** The pre-launch sign-up's consumer (src/lib/phone-verification/server/http.ts preLaunch). */
export function POST(request: Request): Promise<Response> {
  return phoneVerificationResponse('preLaunch', request);
}
