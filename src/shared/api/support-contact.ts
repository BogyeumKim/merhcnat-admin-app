import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { env } from '@/shared/config/env';
import { isExternalLink } from '@/shared/ui/web-screen/external-link';

import { apiJson } from './client';

/** 형식이 틀린 항목은 없는 것으로 본다: 그 버튼만 숨기고 나머지는 쓴다. */
export const supportContactSchema = z.object({
  /** 화면에 읽는 번호("1544-0000"). 걸 때는 숫자만 쓴다. */
  phone: z.string().regex(/^\d[\d-]{2,19}$/).optional().catch(undefined),
  /** 화면에 그대로 보이는 운영 시간 문구. */
  hours: z.string().trim().min(1).optional().catch(undefined),
  /** 카카오톡이 있으면 앱으로, 없으면 브라우저로 열린다. */
  kakaoChannelUrl: z.string().refine(isExternalLink).optional().catch(undefined),
});

export type SupportContact = z.infer<typeof supportContactSchema>;

/** `GET /api/customer-center`: 고객센터 연락처. 로그인 전 화면에서도 쓰므로 토큰 없이 열려 있다. */
async function fetchSupportContact(signal?: AbortSignal): Promise<SupportContact> {
  if (__DEV__ && env.apiMock) return { phone: '1544-0000', hours: '평일 09:00~18:00', kakaoChannelUrl: 'https://pf.kakao.com/_sample/chat' };
  return apiJson('/api/customer-center', supportContactSchema, { signal });
}

/** 연락할 수단이 하나라도 있으면 그 값, 없거나 받지 못했으면 `null`(연락 버튼을 그리지 않는다). */
export function useSupportContact(): SupportContact | null {
  const { data } = useQuery({ queryKey: ['support-contact'], queryFn: ({ signal }) => fetchSupportContact(signal), staleTime: Infinity });
  return data?.phone || data?.kakaoChannelUrl ? data : null;
}
