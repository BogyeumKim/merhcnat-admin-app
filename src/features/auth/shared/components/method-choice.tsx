import { Column, RNHostView, Row, Spacer } from '@expo/ui';
import { Image } from 'expo-image';
import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { openSheet } from '@/shared/lib/open-sheet';
import { radius, spacing, useNativeColors } from '@/shared/theme';
import { DecorativeIcon } from '@/shared/ui/decorative-icon';
import { FILL_ROW } from '@/shared/ui/fill-row';
import { FitRow } from '@/shared/ui/fit-row';
import { FormAlert } from '@/shared/ui/form-alert';
import { IconButton } from '@/shared/ui/icon-button';
import { icons } from '@/shared/ui/icons';
import { LinkText } from '@/shared/ui/link-text';
import { DISCLOSURE_SIZE } from '@/shared/ui/list-row-metrics';
import { NativeButton } from '@/shared/ui/native-button';
import { NativeText } from '@/shared/ui/native-text';
import { PressableBox } from '@/shared/ui/pressable-box';
import { SheetFormScreen } from '@/shared/ui/sheet-form-screen';
import { Spinner } from '@/shared/ui/spinner';

import { StepHeader } from './step-header';
import { TOP_BAR_GLYPH } from './top-bar';
import type { ChallengeMethod, ChallengeOption } from '../model/schemas';

type MethodChoiceProps = {
  methods: ChallengeOption[];
  /** 마지막으로 인증에 성공한 수단: "최근 사용" 배지와 진한 테두리. */
  recentMethod?: ChallengeMethod;
  /** 발송 요청 중인 수단: 그 카드는 셰브런 대신 스피너, 다른 카드는 흐리게 눌리지 않는다. */
  sendingMethod: ChallengeMethod | null;
  errorMessage: string | null;
  /** 카드(또는 이메일 받기)를 누름: 같은 수단이어도 항상 새 코드를 보낸다. */
  onChoose: (method: ChallengeMethod) => void;
  /** 진행 막대 줄 끝 X: 인증을 그만두고 시트를 닫는다. */
  onCancel: () => void;
  /**
   * 머리 문구. 기본은 로그인 2단계 문구이고, 생체 등록 본인 확인은 "생체 인증을 켜려면 본인 확인이 필요해요"를 넘긴다.
   * 로그인 도움말 링크("휴대폰 번호가 바뀌었나요?")는 로그인 전 화면(`/login-help`)이라 로그인 2단계에서만 보인다(`loginHelp`).
   */
  copy?: { title: string; emailOnlyTitle: string; body: string };
  loginHelp?: boolean;
};

/** 카카오톡 자체 마크(노란 말풍선, Kakao 브랜드 자산). 다른 채널은 회색 타일 위에 단순 글리프를 쓴다. */
const KAKAO_MARK = require('@/assets/images/channel-kakao.svg');
const GLYPHS = {
  SMS: icons.sms,
  EMAIL: icons.mail,
  TOTP: icons.totp,
} as const;
const TILE = 44;
const GLYPH = 22;
const CARD_RING = 1.5;
const TRAILING = DISCLOSURE_SIZE;
/** 발송 중 다른 카드: 눌리지 않음을 흐림으로 보인다(색만이 아니라 탭도 막는다). */
const DIMMED = 0.5;

function ChannelTile({ method }: { method: ChallengeMethod }) {
  const colors = useNativeColors();

  if (method === 'KAKAO') {
    return (
      <Column style={{ width: TILE, height: TILE }}>
        <RNHostView matchContents>
          <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ width: TILE, height: TILE }}>
            <Image source={KAKAO_MARK} style={{ width: TILE, height: TILE }} />
          </View>
        </RNHostView>
      </Column>
    );
  }
  return (
    <Column
      alignment="center"
      style={{ width: TILE, height: TILE, borderRadius: radius.md, backgroundColor: colors.tonal }}>
      <Spacer flexible />
      <DecorativeIcon name={GLYPHS[method]} size={GLYPH} color={colors.text} />
      <Spacer flexible />
    </Column>
  );
}

/** "010-****-0000 알림톡으로 받기"처럼 서버가 마스킹한 수신처를 붙인 안내. 수신처가 없으면(이전 서버) 수단 안내만. */
function useChannelHint() {
  const { t } = useTranslation();
  return ({ method, destination }: ChallengeOption) => {
    if (method === 'KAKAO') return destination ? t('auth.verify.channelKAKAOTo', { destination }) : t('auth.verify.channelKAKAOHint');
    if (method === 'EMAIL') return destination ? t('auth.verify.channelEMAILTo', { destination }) : t('auth.verify.channelEMAILHint');
    return destination ? t('auth.verify.channelSMSTo', { destination }) : t('auth.verify.channelSMSHint');
  };
}

function RecentBadge() {
  const { t } = useTranslation();
  const colors = useNativeColors();
  return (
    <Column style={{ paddingHorizontal: spacing.sm - spacing.xxs, paddingVertical: spacing.xxs, borderRadius: radius.sm, backgroundColor: colors.tonal }}>
      <NativeText variant="caption" tone="secondary">
        {t('auth.verify.recent')}
      </NativeText>
    </Column>
  );
}

/** 진행 막대 줄 끝의 닫기 X(44pt `IconButton`). 그래버 스와이프의 한 번 탭 대안이다(WCAG 2.5.1). */
function CloseButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const colors = useNativeColors();
  return <IconButton icon={icons.close} size={TOP_BAR_GLYPH} weight="medium" color={colors.text} testID="verify-cancel" label={t('auth.verify.close')} onPress={onPress} />;
}

/**
 * 일회용 코드를 받을 방식을 고른다. 서버가 제공하는 방식만 표시한다(서버가 비어 있는 연락처 컬럼은 빼고 내려준다).
 * 닫기는 그래버(아래로 끌기)와 진행 막대 줄 끝 X 둘 다 둔다(`.claude/rules/expo-ui.md` form sheet 그래버).
 */
export function MethodChoice({ methods, recentMethod, sendingMethod, errorMessage, onChoose, onCancel, copy, loginHelp = true }: MethodChoiceProps) {
  const { t } = useTranslation();
  const heading = copy ?? {
    title: t('auth.verify.chooseMethodTitle'),
    emailOnlyTitle: t('auth.verify.emailOnlyTitle'),
    body: t('auth.verify.chooseMethodBody'),
  };
  const colors = useNativeColors();
  const hintOf = useChannelHint();
  const close = <CloseButton onPress={onCancel} />;
  const onlyEmail = methods.length === 1 && methods[0]?.method === 'EMAIL' ? methods[0] : null;
  const sending = sendingMethod !== null;

  // 휴대폰 번호가 없고 이메일만 있는 계정(디자인): 고를 것이 없으니 받을 이메일을 보여주고 바로 보낸다.
  if (onlyEmail) {
    return (
      <SheetFormScreen grabber
        footer={<NativeButton testID="verify-send-email" label={t('auth.verify.sendCode')} loading={sending} disabled={sending} onPress={() => onChoose('EMAIL')} />}>
        <StepHeader title={heading.emailOnlyTitle} body={heading.body} step={{ current: 1, total: 2 }} trailing={close} />
        <Row
          alignment="center"
          spacing={spacing.md}
          style={{ width: '100%', padding: spacing.md, borderRadius: radius.card, backgroundColor: colors.infoSurface }}>
          <ChannelTile method="EMAIL" />
          <Column spacing={spacing.xxs} modifiers={FILL_ROW}>
            <NativeText variant="caption" tone="secondary">
              {t('auth.verify.emailTo')}
            </NativeText>
            <NativeText variant="headline">{onlyEmail.destination ?? t('auth.method.EMAIL')}</NativeText>
          </Column>
        </Row>
        {errorMessage ? <FormAlert boxed message={errorMessage} /> : null}
      </SheetFormScreen>
    );
  }

  return (
    <SheetFormScreen grabber>
      <StepHeader title={heading.title} body={heading.body} step={{ current: 1, total: 2 }} trailing={close} />
      <Column spacing={spacing.sm} style={{ width: '100%', paddingTop: spacing.sm }}>
        {methods.map((option) => {
          const recent = option.method === recentMethod;
          const spinning = option.method === sendingMethod;
          const name = t(`auth.method.${option.method}`);
          // 카드 하나를 버튼 하나로 읽는다: "카카오톡, 최근 사용, 010-****-0000 알림톡으로 받기".
          const a11yLabel = [name, recent ? t('auth.verify.recent') : null, hintOf(option)].filter((part) => part !== null).join(', ');
          return (
            <PressableBox
              key={option.method}
              testID={`channel-${option.method}`}
              onPress={() => {
                if (!sending) onChoose(option.method);
              }}
              label={a11yLabel}
              // 스피너는 그림이라 읽히지 않는다: 발송 중인 카드는 값으로 "보내고 있어요"를 알린다.
              value={spinning ? t('auth.verify.sending') : undefined}
              style={{
                width: '100%',
                padding: CARD_RING,
                borderRadius: radius.card,
                backgroundColor: recent ? colors.ink : colors.hairline,
                opacity: sending && !spinning ? DIMMED : 1,
              }}>
              {/* 폭은 퍼센트 대신 `FILL_ROW` 글 열이 채운다: iOS 버튼 라벨 안에서는 `'100%'`가 풀리지 않는다(`PressableBox`). */}
              <Row
                alignment="center"
                spacing={spacing.md}
                style={{ padding: spacing.md - CARD_RING, borderRadius: radius.card - CARD_RING, backgroundColor: colors.card }}>
                <ChannelTile method={option.method} />
                {/* 글 열이 남는 폭만 받아 줄바꿈된다: 긴 안내(영문 카카오톡 등)가 셰브런을 밀어내지 않게. */}
                <Column spacing={spacing.xxs} modifiers={FILL_ROW}>
                  {/* 이름 옆 "최근 사용" 배지. 한 줄에 들어가지 않으면(큰 글꼴, 긴 이름) 배지가 아래 줄로 내려간다:
                      Compose `Row`는 자식을 순서대로 재서 긴 이름이 배지 폭을 0으로 만든다. */}
                  <FitRow spacing={spacing.sm} stackedSpacing={spacing.xxs}>
                    <NativeText variant="headline">{name}</NativeText>
                    {recent ? <RecentBadge /> : null}
                  </FitRow>
                  <NativeText variant="subhead" tone="secondary">
                    {hintOf(option)}
                  </NativeText>
                </Column>
                {spinning ? (
                  <Spinner color={colors.secondaryText} size={TRAILING} />
                ) : (
                  <DecorativeIcon name={icons.chevronRight} size={TRAILING} color={colors.secondaryText} />
                )}
              </Row>
            </PressableBox>
          );
        })}
      </Column>
      {/* 실패는 카드 목록 바로 아래(디자인 1-5): 다른 카드를 다시 고를 수 있게 목록은 그대로 둔다. */}
      {errorMessage ? <FormAlert boxed message={errorMessage} /> : null}
      {loginHelp ? (
        <Column alignment="center" style={{ width: '100%' }}>
          <LinkText testID="verify-phone-changed" onPress={() => void openSheet({ pathname: '/login-help', params: { open: 'phone' } })}>
            {t('auth.verify.phoneChanged')}
          </LinkText>
        </Column>
      ) : null}
    </SheetFormScreen>
  );
}
