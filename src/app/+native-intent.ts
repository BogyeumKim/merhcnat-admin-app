import { redirectSystemPath as filterSystemPath } from '@/core/navigation/native-intent';
import { isSignedInNow } from '@/features/auth';

/** 외부 링크 필터(허용 목록, 로그인 전 차단). 로직은 `core/navigation/native-intent.ts`. */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  return filterSystemPath({ path, initial, signedIn: isSignedInNow() });
}
