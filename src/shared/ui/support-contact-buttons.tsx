import { Column } from '@expo/ui';

import type { SupportContact } from '@/shared/api/support-contact';
import { useTranslation } from '@/shared/i18n';
import { openSupportChat, openSupportPhone } from '@/shared/lib/support-contact';
import { spacing } from '@/shared/theme';

import { DecorativeIcon } from './decorative-icon';
import { useEqualHeights } from './equal-heights';
import { FitRow } from './fit-row';
import { icons, type IconSource } from './icons';
import { NativeButton } from './native-button';
import { NativeText } from './native-text';

/** Kakao 브랜드 고정 색(`assets/images/channel-kakao.svg`와 같은 값): 노란 원 + 진갈색 말풍선. 테마와 무관하다. */
export const KAKAO_YELLOW = '#FAE100';
export const KAKAO_BROWN = '#3C1E1E';
/** 전화 마크 색(웹 고객센터 전화 버튼과 같은 값). 카카오 마크와 짝이라 테마와 무관하다. */
const PHONE_GREEN = '#157A3A';
const PHONE_WHITE = '#FFFFFF';
/** 원 22pt = 글리프 12 + 위아래 5. 고정 크기 Column 안의 Icon은 Android에서 가운데 오지 않아 패딩으로 만든다. */
const MARK_GLYPH = 12;
const MARK_PADDING = 5;
const MARK_SHAPE = { padding: MARK_PADDING, borderRadius: (MARK_GLYPH + MARK_PADDING * 2) / 2 } as const;
const FULL_WIDTH = { width: '100%' } as const;

/**
 * 연락 수단 마크를 네이티브로 그린다(색 원 + 글리프, 카카오톡·전화가 같은 모양). SVG(`expo-image`)는 `RNHostView`가 필요한데,
 * SwiftUI `Button` 라벨 안의 RN 뷰는 그 자리의 탭을 가로챌 수 있어 버튼 안에는 네이티브 도형만 둔다.
 */
function ContactMark({ icon, fill, glyph }: { icon: IconSource; fill: string; glyph: string }) {
  return (
    <Column style={{ ...MARK_SHAPE, backgroundColor: fill }}>
      <DecorativeIcon name={icon} size={MARK_GLYPH} color={glyph} />
    </Column>
  );
}

type SupportContactButtonsProps = {
  /** `useSupportContact()`의 값. `null`이면 부르는 쪽이 이 요소(와 푸터 자리)를 만들지 않는다. */
  contact: SupportContact;
  /** 위에 "고객센터 연락하기" + 운영 시간을 둔다(로그인 도움말 시트 하단, PDF p3). */
  header?: boolean;
};

/**
 * 고객센터 연락 버튼 한 쌍: [카카오톡 상담] [전화 상담]을 반반 나란히(PDF p3, p8, p33~42). 고르는 창을 따로 띄우지 않는다.
 *  두 칸은 부모 폭을 똑같이 나눠(`FILL_ROW`와 같은 분배) 시트·차단 화면·넓은 창 어디서든 맞는다(창 폭으로 계산하지 않는다).
 *  나란할 때 두 버튼 높이를 같게 맞춘다(`useEqualHeights`).
 *  반 폭에 라벨이 한 줄로 들어가지 않으면(큰 글꼴, 긴 언어, 좁은 창) `FitRow`가 위아래로 쌓는다: 반 폭에서는 라벨이 한 글자씩
 *  줄바꿈되어 버튼이 매우 높아지고, 시트 하단에서 잘렸다. 쌓이면 각 칸이 전체 폭이다.
 *  서버가 주지 않은 수단의 버튼은 그리지 않는다(하나만 있으면 전체 폭).
 *  `@expo/ui` 요소이므로 `NativeHost`/폼 셸 안에서 쓴다. 연타와 실패 토스트는 `openSupportChat`/`openSupportPhone`이 처리한다.
 */
export function SupportContactButtons({ contact, header = false }: SupportContactButtonsProps) {
  const { t } = useTranslation();
  const equal = useEqualHeights();
  const { phone, kakaoChannelUrl } = contact;

  return (
    <Column
      spacing={spacing.sm}
      style={FULL_WIDTH}>
      {header ? (
        <Column
          spacing={spacing.xxs}
          style={FULL_WIDTH}>
          <NativeText variant="headline">{t('support.title')}</NativeText>
          {contact.hours ? (
            <NativeText
              variant="subhead"
              tone="secondary">
              {contact.hours}
            </NativeText>
          ) : null}
        </Column>
      ) : null}
      <FitRow
        equalWidths
        spacing={spacing.sm}
        stackedSpacing={spacing.sm}>
        {kakaoChannelUrl ? (
          <Column modifiers={equal.cellModifiers}>
            <NativeButton
              variant="tonal"
              label={t('support.kakao')}
              accessibilityLabel={t('support.kakaoA11y')}
              leading={<ContactMark icon={icons.kakaoTalk} fill={KAKAO_YELLOW} glyph={KAKAO_BROWN} />}
              equalHeight={equal.slot(0)}
              onPress={() => void openSupportChat(kakaoChannelUrl)}
              testID="support-kakao"
            />
          </Column>
        ) : null}
        {phone ? (
          <Column modifiers={equal.cellModifiers}>
            <NativeButton
              variant="tonal"
              label={t('support.phone')}
              accessibilityLabel={t('support.phoneA11y', { phone })}
              leading={<ContactMark icon={icons.phone} fill={PHONE_GREEN} glyph={PHONE_WHITE} />}
              equalHeight={equal.slot(1)}
              onPress={() => void openSupportPhone(phone)}
              testID="support-phone"
            />
          </Column>
        ) : null}
      </FitRow>
    </Column>
  );
}
