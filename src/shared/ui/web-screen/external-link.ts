/**
 * 카카오톡 채널 주소: 호스트는 정확히 `pf.kakao.com`, 경로는 채널 ID(`_` + 영문·숫자 최대 12자)와 카카오가 정한 두 하위 화면뿐.
 * 쿼리·해시·사용자 정보·포트·퍼센트 인코딩·끝 `/`는 받지 않는다: 주소에 실을 수 있는 값이 채널 ID 길이를 넘지 못한다.
 */
const KAKAO_CHANNEL = /^https:\/\/pf\.kakao\.com\/_[A-Za-z0-9]{1,12}(?:\/(?:chat|friend))?$/;

/** 전화번호: 숫자만(국제 번호 `+`), 최대 15자리(E.164). 웹은 숫자만 싣는다(`customer-center.tsx`). `*`·`#`·`,` 다이얼 코드는 받지 않는다. */
const PHONE = /^tel:\+?\d{3,15}$/;

/**
 * WebView 밖(OS 전화 앱·카카오톡·브라우저)으로 열 수 있는 주소인지. 이 둘 말고는 어떤 주소도 밖으로 열지 않는다.
 * 원문 그대로 비교한다: WebView가 주는 주소는 이미 정규화돼 있어(스킴·호스트 소문자) 정규화가 필요한 주소는 거부해도 된다.
 */
export const isExternalLink = (url: string): boolean => KAKAO_CHANNEL.test(url) || PHONE.test(url);
