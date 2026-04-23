# PolicySync Prototype

게임 정책 변경 시 기존 정책과의 충돌을 분석하는 Next.js 14 데모입니다.

## 실행 방법

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:3000`을 열면 됩니다.

## 환경 변수

`.env.local` 파일을 만들고 아래 값을 넣으세요.

```bash
ANTHROPIC_API_KEY=your_key_here
```

키가 없으면 `/api/analyze`는 데모용 mock 분석 결과를 반환합니다.

## 포함 기능

- 자연어 변경 요청 입력
- 카테고리별 정책 사이드바
- Claude API 기반 충돌 분석 `/api/analyze`
- Critical / Warning / Info 리포트 카드
- 기획 / 개발 / QA 체크리스트
- React Flow + dagre 정책 관계 맵
- 로컬스토리지 기반 변경 이력

## 주요 파일

- `app/page.tsx`
- `app/api/analyze/route.ts`
- `app/components/*`
- `data/policies.json`
