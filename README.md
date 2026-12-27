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

## Firebase 배포와 공유

[단단이밥상 열기](https://dandan-bapsang-3jkx3w.web.app) · [배포 결과](https://github.com/m159951m-cmd/dandan-bapsang/actions/workflows/deploy.yml)

main 브랜치에 반영하면 GitHub Actions가 검사를 실행하고 public 폴더를 Firebase Hosting에 배포합니다. 배포 권한은 지정된 저장소의 main 배포 작업에만 부여됩니다. 장기 키를 저장하지 않습니다.

Google 계정으로 로그인하세요. 소유자는 **우리 가족 → 가족 접근 관리**에서 가족의 Google 이메일을 허용하거나 삭제할 수 있습니다. 아이 별점은 보호자가 프로필을 바꿔 대신 입력합니다. 별도 기기의 기록은 **우리 가족 → 백업 불러오기**에서 옮길 수 있습니다. 불러오기는 공유 기록 전체를 교체합니다.

- Cloud Firestore Standard 서울 리전의 family/plan 문서에 버전과 기록을 저장합니다. members 컬렉션은 소유자만 관리합니다.
- 배포 작업은 Hosting만 배포합니다. 보안 규칙은 공개 소스에서 자동 배포하지 않습니다. 규칙 변경은 소유자가 firestore.rules.template 파일을 로컬 firestore.rules로 복사하고 __OWNER_EMAIL__ 부분을 본인의 소문자 Google 이메일로 교체한 후 검토하고 `npx -y firebase-tools@latest deploy --only firestore:rules`로 적용합니다.
- 소유자는 **우리 가족 → 쿠팡 API 연결 관리**에서 쿠팡 파트너스 키를 등록하거나 해제할 수 있습니다. 등록 시 달걀 상품 검색을 시험합니다. 키는 전용 서버에서 암호화하며 앱 백업에는 포함하지 않습니다. 장보기의 **쿠팡 상품·가격 조회**로 검색하고 필요하면 표시 가격을 구매 금액에 반영합니다. 실제 주문과 결제는 쿠팡에서 진행하세요.
