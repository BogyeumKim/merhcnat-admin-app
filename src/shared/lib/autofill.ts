import { type NativeModule, requireOptionalNativeModule } from 'expo';

/** 로컬 Expo 모듈 `modules/autofill`(Android 전용). */
declare class AutofillModule extends NativeModule {
  commitAsync(): Promise<void>;
}

/** iOS와 모듈을 넣기 전 빌드에서는 `null`(호출하지 않음). iOS는 화면 전환 때 OS가 저장을 제안한다. */
const native = requireOptionalNativeModule<AutofillModule>('Autofill');

/**
 * 로그인 성공 직후 부른다: Android 비밀번호 관리자가 아이디·비밀번호 저장을 제안한다. 앱은 값을 읽거나 보관하지 않는다.
 * 실패해도 로그인 흐름에는 영향이 없으므로 무시한다.
 */
export function commitAutofill() {
  native?.commitAsync().catch(() => undefined);
}
