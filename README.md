This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## 배포

서울 운영 배포는 Jenkins와 Argo CD에서 진행한다. 모든 브랜치의 Vercel Git 자동 배포는 `vercel.json`에서 꺼 두었다.

## 추억 지도 회귀 테스트

Node 22에서 `npm ci --legacy-peer-deps`로 설치한다. `npx playwright install chromium` 후 `npm run harness`를 실행하면 Storybook의 지도 화면을 모바일 크기로 검증한다. 로컬 Chrome을 사용하려면 `VVUE_BROWSER_CHANNEL=chrome`을 설정한다. 테스트 결과는 `harness/harness-results/`에 생성된다.

`npm run harness:k3s`는 localhost:18080에 배포된 앱과 연결된 두 데모 계정을 사용한다. 계정 비밀번호는 로컬의 `~/.vvue-local/sky-demo-password`, `sea-demo-password`에서 읽는다. 각 계정으로 로그인해 API로 두 일정의 사진과 후기를 저장한 뒤, 브라우저에서 지도 검색·필터·사진 핀·상세 이동을 확인한다. 테스트에서 만든 일정과 추억은 실행 후 삭제한다.

반복 일정 SSE 검증은 두 계정의 알림함을 열어 둔 채 1월 31일에 시작한 월간 일정의 3월 31일 회차 알림을 발송한다. 각 화면에서 SSE 이벤트 ID와 표시된 알림 ID를 대조하고, 클릭 후 선택 날짜와 일정명을 확인한다. 전체 K3s 하네스에 포함되며 다음 명령으로 이 시나리오만 연속 두 번 실행할 수 있다.

```sh
npm run harness:k3s -- --grep '반복 일정 SSE' --repeat-each=2
```

실행에는 Java 21, Python 3, kubectl과 인접한 백엔드 저장소가 필요하다. 백엔드 경로는 `VVUE_BACKEND_DIR`로 지정할 수 있다. kubectl은 `KUBECONFIG`의 `k3d-vvue` 컨텍스트와 `vvue` 네임스페이스를 사용한다. 테스트별 임시 Job만 시간을 고정하며 검증 후 Job과 ConfigMap, 생성한 일정을 정리한다.
