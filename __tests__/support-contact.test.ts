import { supportContactSchema } from '@/shared/api/support-contact';

jest.mock('@/shared/api/client', () => ({ apiJson: jest.fn() }));

test('고객센터 연락처: 형식이 틀린 항목만 버리고, 카카오톡 채널 밖의 주소는 받지 않는다', () => {
  expect(supportContactSchema.parse({})).toEqual({});
  expect(supportContactSchema.parse({ phone: '1544-0000', hours: ' ', kakaoChannelUrl: 'https://pf.kakao.com/_abc/chat' })).toEqual({
    phone: '1544-0000',
    kakaoChannelUrl: 'https://pf.kakao.com/_abc/chat',
  });
  expect(supportContactSchema.parse({ phone: '*21#1234', kakaoChannelUrl: 'https://pf.kakao.com.example.com/_abc' })).toEqual({});
});
