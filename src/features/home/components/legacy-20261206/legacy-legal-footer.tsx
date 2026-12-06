import { View } from 'react-native';

import { useTranslation } from '@/shared/i18n';
import { appVersionLabel } from '@/shared/lib/app-version';
import { spacing } from '@/shared/theme';
import { AppText } from '@/shared/ui/app-text';

import { CARD_INSET } from './legacy-home-card';

/** 가운뎃점 칸의 폭. 줄 맨 앞 점은 이 폭만큼 왼쪽 밖으로 밀려 잘린다. */
const DOT_WIDTH = spacing.md;

/**
 * 홈 화면 맨 아래의 조용한 블록: 약관 링크와 앱 버전.
 * 약관 줄은 토큰 단위로 줄바꿈한다(웹 `MetaLine`과 같은 방식): 토큰마다 [점 | 이름] 한 덩이라 자리가 모자라면 덩이째 다음 줄로 넘어가고,
 * 각 줄의 첫 점은 안쪽 줄을 점 폭만큼 왼쪽으로 당긴 뒤 바깥에서 잘라 보이지 않는다. 그래서 줄 끝이나 줄 맨 앞에 "·"가 남지 않는다
 * (펼친 Duo에서 한 문자열이 "·" 뒤에서 꺾였다, 2026-12-04). 점은 장식이라 스크린 리더에서 뺀다.
 * 아래 여백은 탭 바 위 마지막 블록이 화면 끝에 붙어 보이지 않게 넉넉히 둔다.
 */
export function LegalFooter() {
  const { t } = useTranslation();
  const links = [t('home.legalTerms'), t('home.legalPrivacy'), t('home.legalEft')];

  return (
    <View style={{ gap: spacing.xs, paddingHorizontal: CARD_INSET, paddingBottom: spacing.xl }}>
      <View style={{ overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginLeft: -DOT_WIDTH }}>
          {links.map((link) => (
            <View key={link} style={{ flexDirection: 'row', flexShrink: 1 }}>
              <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ width: DOT_WIDTH }}>
                <AppText variant="caption" tone="secondary" style={{ textAlign: 'center' }}>
                  ·
                </AppText>
              </View>
              <AppText variant="caption" tone="secondary" style={{ flexShrink: 1 }}>
                {link}
              </AppText>
            </View>
          ))}
        </View>
      </View>
      <AppText variant="caption" tone="secondary">
        {t('home.version', { version: appVersionLabel() })}
      </AppText>
    </View>
  );
}
