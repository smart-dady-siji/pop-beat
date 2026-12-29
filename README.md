# Block Pop — 2D 모바일 블록 배치 퍼즐

추가 설치 **0MB**로 바로 실행·테스트할 수 있는 순수 HTML5 Canvas + PWA 모바일 퍼즐 게임입니다.
추후 **Capacitor**로 감싸 안드로이드 APK/AAB로 변환할 수 있도록 `www/` 폴더 구조로 구성되어 있습니다.

## 폴더 구조

```
C:\mobile_game\
├── start.bat        # 더블클릭으로 로컬 서버 실행
├── server.py        # Python 내장 개발 서버 (PC + 같은 Wi-Fi 폰 접속 지원)
└── www\             # 웹앱 / PWA 루트 (추후 Capacitor webDir로 그대로 사용)
    ├── index.html
    ├── manifest.json
    ├── sw.js
    ├── icon.svg
    ├── css\style.css
    └── js\
        ├── main.js      # 부트스트랩, HUD, 스킨 모달, 아이템 바, PWA 등록
        ├── game.js      # 8x8 보드, 드래그·스냅, 콤보, 5종 아이템, Undo, 자동저장
        ├── renderer.js  # 고해상도 Canvas, 6종 블록 재질, 조준 미리보기, 다중 클리어 연출
        ├── skins.js     # 6종 원클릭 프리셋 + 배경/블록/색상/보드 개별 커스터마이징
        ├── shapes.js    # 블록 조각 정의, 기본 팔레트, 억까 방지 스폰 로직
        └── audio.js     # Web Audio API 신스 효과음(폭발·레이저·콤보 등) + 진동 피드백
```

## 다시 실행하는 방법

### 1. PC 브라우저에서 플레이
1. `C:\mobile_game\start.bat`을 더블클릭하거나 터미널에서 실행:
   ```powershell
   python C:\mobile_game\server.py
   ```
2. 브라우저에서 `http://localhost:8000` 접속 (`F12` → `Ctrl+Shift+M`으로 모바일 화면 확인)

### 2. 스마트폰에서 터치 테스트 (같은 Wi-Fi)
- 서버 실행 시 출력되는 `[폰 접속] http://192.168.x.x:8000` 주소를 스마트폰 브라우저에 입력
- Chrome / Safari 메뉴 → **홈 화면에 추가**로 앱처럼 전체화면 설치 가능

## 오늘 구현된 기능 요약
- **핵심 퍼즐**: 8×8 보드, 손가락 위로 띄우는 모바일 터치 오프셋 + 미세 자석 스냅, 완성 예정 줄 실시간 하이라이트
- **스킨 & 테마 커스터마이징 (🎨)**:
  - 6종 원클릭 프리셋 (`미드나잇 기본`, `따뜻한 우드`, `파스텔 캔디`, `사이버펑크`, `레트로 8비트`, `오션 크리스탈`)
  - 배경(6종)·블록 재질(6종)·색상 팔레트(6종)·보드 프레임(5종) 개별 조합 + 실시간 미리보기 + 자동 저장
- **손맛 & 화려한 이펙트**:
  - 들기·착지·복귀 시 미세 떨림, 착지 바운스, 잔광 링, 미세 스파크
  - 2줄 이상 동시 클리어 시 라인 에너지 빔, 교차점 스타버스트, 별/불꽃놀이 파티클, 보드 플래시, 임팩트 배너
- **아이템 5종 (하단 바)**:
  - `🔄 회전`, `💣 3×3 폭탄`, `🧨 5×5 대형 폭탄`, `🎲 랜덤 블록 교체`, `⚡ 십자 레이저`
  - 3줄 이상/올 클리어 시 랜덤 아이템 +1 지급, Undo 복구, 게임 오버 시 아이템 구출 지원
- **자동 저장**: 게임 진행 상태·최고 점수·보유 아이템·선택 스킨 모두 `localStorage` 자동 저장

## 추후 Capacitor로 안드로이드 앱 패키징하기
```powershell
cd C:\mobile_game
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Block Pop" "com.mygame.blockpop" --web-dir www
npx cap add android
```
