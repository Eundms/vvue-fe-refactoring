# 시즌 편지 로컬 K3s 하네스

로컬 k3d-vvue의 두 데모 계정과 전용 emptyDir MySQL을 사용한다. 테스트 헤더가 있는 브라우저만 테스트 웹·API로 라우팅한다. 기존 로컬 앱과 호스트 시계는 그대로 사용한다. 테스트는 전용 회차의 개봉 시각을 바꿔 자정 전후의 화면을 확인한다.

1. 백엔드에서 `sh gradlew bootJar` 후 `docker build -t vvue-kan65-api:verified .`를 실행한다.
2. 프론트엔드에서 `docker build -t vvue-kan65-web:verified .`와 `k3d image import vvue-kan65-api:verified vvue-kan65-web:verified -c vvue`를 실행한다.
3. 프론트엔드 루트에서 `python3 harness/seasonal-mail/prepare.py`로 전용 파드를 준비한다.
4. API가 시작되면 `VVUE_MAIL_QA=1 npx playwright test --config harness/k3s.config.ts seasonal-mail`을 실행한다.
5. 테스트를 마치면 `docker exec k3d-vvue-server-0 kubectl -n vvue delete ingressroute,service,pod kan65-mail-qa`로 테스트 리소스를 정리한다.
