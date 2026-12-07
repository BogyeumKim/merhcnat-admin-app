import { compareVersions, validate } from 'compare-versions';
import * as Application from 'expo-application';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { navigateOnce } from '@/shared/lib/navigation-lock';
import { useBlockingPayload } from '@/shared/model/blocking-payload';
import { showErrorToast } from '@/shared/ui/toast';

import { openStore } from '../model/update';

/**
 * 필수 업데이트 화면의 동작: 현재/필요 버전, 스토어 열기(실패하면 토스트), 앱으로 돌아오면 버전 다시 확인.
 * 필요 버전은 403 `data.minAppVersion`이다(URL이 아니라 `routeBlockingError`가 남긴 메모리 값, 없으면 `isInternal: false`로 화면이 돌려보냄): 서버는 새 버전이 있으면 항상 필수로 올리므로 최신 버전과 같다.
 * 다시 확인: 버전만 알려주는 서버 API가 없어(보류) 이 값과 설치된 버전을 비교한다.
 * 이미 최신이면 이 화면을 닫아 이전 화면으로 돌아가고, 서버가 여전히 막으면 다음 요청이 `UPDATE_REQUIRED`로 다시 띄운다.
 * (대부분 스토어 업데이트는 앱 프로세스를 다시 시작하므로 실제로는 새 실행에서 로그인부터 다시 확인된다.)
 * 화면(`update-required-screen.tsx`)은 렌더링만 한다.
 */
export function useUpdateRequired() {
  const { t } = useTranslation();
  const payload = useBlockingPayload('update');
  const required = payload?.minAppVersion;
  const current = Application.nativeApplicationVersion ?? '';

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || !required || !current) return;
      // 필요 버전을 해석할 수 없으면 최신인지 알 수 없어 화면을 유지한다(`compareVersions`는 형식이 틀리면 예외).
      if (!validate(required) || !validate(current) || compareVersions(current, required) < 0) return;
      navigateOnce(() => {
        if (router.canGoBack()) router.back();
        else router.replace('/sign-in');
      });
    });
    return () => subscription.remove();
  }, [current, required]);

  return {
    isInternal: payload !== null,
    current,
    required,
    update: async () => {
      if (!(await openStore())) showErrorToast({ id: 'update:store', title: t('updateRequired.storeUnavailable') });
    },
  };
}
