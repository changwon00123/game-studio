# 말랑마을 v2.3.1 — 전체 설치/복구판

이 압축파일에는 기존 업데이트 파일과 다르게 **작동에 필요한 전체 파일**이 포함되어 있습니다. game-studio 저장소에서 없어진 14개 필수 파일을 포함해, 기존 기능과 단체 퀴즈를 모두 복원합니다.

## GitHub Pages 적용
1. 압축을 해제합니다.
2. https://github.com/changwon00123/game-studio 의 main 브랜치 루트에서 Add file → Upload files를 선택합니다.
3. 압축을 푼 폴더 **안의 내용물 전체**를 업로드합니다. index.html, admin.html, css/, js/, data/가 저장소 최상위에 위치하도록 합니다. ZIP 파일 자체나 ZIP의 바깥 폴더를 올리지 않습니다.
4. 기존 같은 경로의 파일은 덮어쓰되, 저장소에 존재하는 별도 게임 및 다른 폴더는 삭제하지 마세요. js/config.js 등 숨김 여부와 관련 없이 필수 파일을 모두 포함합니다.
5. GitHub Actions에서 배포가 성공하면 아래 새 주소를 열어 주세요.
   - 강사: https://changwon00123.github.io/game-studio/admin.html?v=2.3.1
   - 학생: https://changwon00123.github.io/game-studio/index.html?v=2.3.1
6. 기존 수업 탭은 Ctrl+F5 등으로 강력 새로고침합니다.

## Firebase
기존 Firebase 웹 앱 설정(city-7b713)을 js/config.js에 복원했고 IS_DEMO=false입니다. 기존 Firebase 데이터베이스를 그대로 사용합니다. 새로운 프로젝트 생성이나 기존 데이터 삭제는 필요하지 않습니다. Firebase 콘솔의 Firestore 규칙에 v2.3의 firestore.rules 전체 내용을 게시하지 않았다면 백업 후 게시하세요. 이미 이 버전의 규칙을 게시했다면 이번 복구에서는 다시 게시할 필요 없습니다. GitHub에 firestore.rules를 올리는 것 자체는 규칙 게시가 아닙니다.

## 복구 파일 14개
- css/card-reveal.css
- css/style.css
- data/items-extra.js
- data/questions-extra.js
- data/questions.js
- js/config.js
- js/render/items-extra.js
- js/render/pixels.js
- js/render/slime-extra.js
- js/render/village.js
- js/ui/card-touch.js
- js/ui/missions.js
- js/vendor/LICENSE.txt
- js/vendor/qr.js

이외의 모든 v2.3 파일도 함께 포함했습니다. 189개 개인 문제, 별도 단체 퀴즈 40개, 6개 단체 오라, 기존 마을과 투표 기능을 보존합니다. 이전 캐릭터와 포인트는 같은 기존 Firebase 프로젝트 및 마을 코드/브라우저 계정으로 들어오면 그대로 유지됩니다.

## 검증
로컬 소스의 모든 상대 모듈 참조 경로가 실제 파일로 존재하는지 확인하고 45개 기존 자동 테스트 및 모듈 경로 회귀 테스트를 실행했습니다. GitHub Pages에 직접 배포하거나 실제 Firebase 인증 및 규칙을 실서버에서 확인하지는 않았습니다.
