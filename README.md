# 단단이밥상

가족이 한 주의 아침·점심·저녁을 고르고 각자의 별점을 기록하는 모바일 웹 앱입니다.

## 수정 위치

- 기본 메뉴와 조리법은 [public/recipes.js](public/recipes.js)에서 편집합니다. 기존 메뉴의 순서는 저장된 식단에서 식별자로 쓰이므로 유지하세요. 새 메뉴는 아침·점심·저녁 순서로 맨 뒤에 추가하세요.
- 추천, 장보기, 백업 기능은 [public/app.js](public/app.js)에 있습니다.
- 화면은 [public/index.html](public/index.html)과 [public/style.css](public/style.css)에서 수정합니다.

## 테스트

Node.js 24 환경에서 `node --test tests/meal.test.cjs`를 실행합니다.
`public/index.html`을 파일로 열면 해당 브라우저에만 기록됩니다.

가족의 실제 식단 백업, 계정 정보, 서비스 계정 키는 이 공개 저장소에 올리지 마세요.
