# AI에게 전달할 게임 생성 요청서

아래 요구사항을 지켜서 독립 HTML 파일 하나를 만들어 주세요. 학생들과 정한 게임 아이디어는 맨 아래에 입력합니다.

- 모바일 웹 게임입니다. 화면 너비에 맞춰 반응형으로 동작하고, 조작은 터치로 가능해야 합니다. 큰 버튼, 쉬운 한글, 즉각적인 시각 피드백을 제공하세요. 깜빡임, 큰 자동 소리, 복잡한 조작을 피하세요.
- 게임 전체를 단일 HTML로 만들고 CSS와 JS는 HTML 내부에 작성하세요. 외부 이미지/API/라이브러리 의존성은 피하고 Canvas, CSS, SVG, 이모지 등으로 구현하세요.
- <head>에 다음 메타데이터와 공통 스크립트를 정확한 순서로 넣으세요. 게임 ID는 영문 소문자/숫자/하이픈으로 64자 이하이며 반드시 고유해야 합니다.

```html
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="game-id" content="unique-game-id">
<meta name="game-title" content="게임 이름">
<meta name="game-description" content="한 문장 게임 설명">
<meta name="game-icon" content="🎮">
<meta name="game-order" content="100">
<link rel="stylesheet" href="../core/style.css">
<script defer src="../core/config.js"></script>
<script defer src="../core/arcade.js"></script>
<script defer src="../core/game-sdk.js"></script>
```

- 공통 SDK는 defer로 로드하므로 게임 초기화는 DOMContentLoaded 이벤트 이후에 시작하세요. 게임은 사용자가 시작 버튼을 누른 후 시작합니다.
- 게임 종료 시 타이머 및 requestAnimationFrame을 중지하고, 아래 함수를 딱 한 번 호출하세요. 점수는 0 이상 10억 이하의 정수이며 높을수록 좋은 점수로 설계합니다.

```js
PlayRoom.gameOver(Math.max(0, Math.floor(score)));
```

- 자체 랭킹/회원가입/게임오버 모달은 만들지 마세요. 공통 SDK가 담당합니다. `../index.html`로 돌아가는 링크, 점수 표시, 시작 버튼, 짧은 조작 안내는 포함하세요.
- 완성한 HTML 파일 하나를 제공하세요. 게임 ID와 파일 이름은 기존 게임과 중복되지 않게 하세요.

## 학생들과 정한 게임 아이디어
- 주인공:
- 배경:
- 무엇을 하면 점수가 올라가는가:
- 게임이 끝나는 조건:
- 특별한 기능:
