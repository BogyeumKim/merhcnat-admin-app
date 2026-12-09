/** mock 계정별 웹 dev 서버 더미 시나리오(`devScenario`). 웹은 dev 서버에서만 읽고 운영에서는 무시한다. */
const MOCK_DEV_SCENARIOS: Readonly<Partial<Record<string, string>>> = { merchant: 'keyin', totp: 'group' };

/** API mock 모드(`EXPO_PUBLIC_API_MOCK=1`)의 mock 계정일 때만 시나리오, 아니면 `undefined`. */
export function mockDevScenarioOf(userId: string | null, apiMock: boolean): string | undefined {
  return apiMock && userId !== null ? MOCK_DEV_SCENARIOS[userId] : undefined;
}
