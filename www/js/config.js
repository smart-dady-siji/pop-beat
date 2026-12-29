// 🌐 POP BEAT! API 서버 주소 설정
// - 웹 배포(Render / 자체 서버)에서는 빈 문자열('')을 두면 자동으로 현재 도메인(./api/...)을 사용합니다.
// - Android APK / 정적 CDN(Netlify Drop 등)에서 24시간 클라우드 순위표·1:1 대결을 연동하려면
//   아래 API_BASE에 배포된 서버 주소(예: 'https://pop-beat.onrender.com')를 입력하세요.
export const API_BASE = '';

export function canUseRemoteApi() {
  if (API_BASE) return true;
  return location.protocol === 'http:' || location.protocol === 'https:';
}

export function apiUrl(path) {
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (API_BASE) {
    return `${API_BASE.replace(/\/+$/, '')}${clean}`;
  }
  return `.${clean}`;
}
