# 김일청 · 500억봉 스캐너

독립적인 GitHub Pages 사이트. 1단계는 500억봉 탐지와 판정 근거 확인입니다.

사이트: https://kaeng3.github.io/kimilcheong-500b/

## 조건

네 조건을 모두 만족해야 합니다. B: 실제 거래대금 500억원 이상, A: 당일 저가 대비 고가 15% 이상, C: 전일 종가 대비 고가 15% 이상, D: 시가 대비 종가 9% 이상. 백분율 경계는 정수 교차곱으로 계산합니다. 전일 종가 누락과 공급처 대조 불일치는 미확인입니다.

## 데이터

- 코스피·코스닥 공개 종목 목록에서 ETF·ETN·SPAC를 제외합니다. KONEX는 대상이 아닙니다.
- 네이버 목록의 거래대금은 후보를 넓게 찾는 용도입니다. 최종 OHLC·거래대금은 다음 금융 일봉을 사용하고, 전일 종가 및 정규장 종가는 네이버 KRX 자료와 대조합니다.
- 첫 데이터는 사용자가 제공한 기존 BoxLevels 프로그램이 2026-12-01 21:11 KST에 저장한 공개 시세를 다시 계산한 결과입니다. 계좌·보유종목·인증정보는 포함하지 않습니다.
- 최초 화면과 '결과 새로고침'은 GitHub에 마지막으로 저장된 결과를 조회합니다. 브라우저에서 시장 전체 수집을 시작하는 버튼이 아닙니다.
- 한국 시간 07:50 브리핑은 외부 통합 예약에서 담당합니다. GitHub 수집 예약은 평일 15:31·20:01 두 번입니다. 실제 시작은 지연될 수 있습니다.
- 15:31에 정규장 시세와 박스를 갱신합니다. 20:01에는 정규장 재확인과 주도주 분봉·Pages 작업 뒤 같은 실행에서 KIS 통합 일봉·분봉을 순차 처리합니다. Pages 오류가 있어도 저장된 거래일로 통합 수집을 시도합니다.
- 평일 21:05에는 누락 복구만 점검합니다. 최신 main의 정규장 거래일, 통합 일봉 세 파일과 분봉 보고서를 비교합니다. 완료된 건은 건너뛰며 미완료 분봉은 해당 일봉 기준으로 한 차례 다시 확인합니다. 일봉은 기존 98% 보존 기준을 유지합니다. 분봉 미완료는 진단 저장 후 실패로 표시합니다.
- 일반 push는 배포합니다. 시세 요청은 `[refresh market]` 또는 수동 `refresh_market=true`, 차트 요청은 `[refresh charts]`입니다. 같은 회차 성공본은 재사용합니다. 시세를 강제 갱신하려면 수동 `force_refresh=true`도 켭니다. 정규장 주도주 변경과 수동 `collect_leader_minutes` 경로도 유지합니다.
- 통합 자동 수집은 20:01 회차와 21:05 복구에서만 시작합니다. 별도 수동 수집은 KIS integrated daily collection에서 `target_date`(빈칸은 오늘), `force` 또는 `bootstrap`을 사용합니다. 미래·당일 20시 이전·최신본보다 오래된 날짜의 덮어쓰기는 차단합니다. 분봉만 다시 확인할 때는 KIS integrated minute verification을 실행합니다.
- 통합 변경분을 저장한 경우에만 배포 전용 요청을 한 번 보냅니다. 배포만 복구하려면 Scan and Pages의 `refresh_market`과 `collect_leader_minutes`를 모두 끕니다. 박스 캐시가 없으면 복원 작업이 실행될 수 있습니다. 통합 예약에서는 같은 시각에 별도 강제 수집을 요청하지 않습니다.
- 수집 실패 시 마지막 정상 결과를 보존하고 update-status.json에 실패를 기록합니다. 과거 거래일 자료를 오늘 자료로 바꾸어 표시하지 않습니다.
- 공개 웹 시세는 보장된 증권사 API가 아닙니다. 실제 데이터의 세션·수정주가 기준 때문에 키움 HTS와 결과가 다를 수 있습니다. HTS와의 완전 일치를 주장하지 않습니다.
- 휴장일 실행은 공급처의 최신 관측일을 그대로 표시합니다. 거래대금 누락이나 부분 수집은 미확인/부분 결과로 표시합니다.

## 실행 및 검증

별도 패키지 설치 없이 Python 3.12+와 Node.js 22+를 사용합니다.

```sh
python -m http.server 8080
python scan.py
python -m unittest discover -s tests -p 'test_*.py' -v
node --test tests/*.test.js
```

## 설계 참고

판정식은 사용자의 키움 이미지 및 기존 500b_leader_system의 scanner/five_hundred_bar.py와 대조했습니다. 설계·구현 분해·에러 경계 검토는 affaan-m/ECC의 planner와 architect 문서를 참고했습니다. 외부 에이전트 패키지를 전역 설치하지 않았습니다.

- https://github.com/affaan-m/ECC/blob/main/agents/planner.md (검토 blob e9e282f54d5ea8dbecae31d00c8647960c089f05)
- https://github.com/affaan-m/ECC/blob/main/agents/architect.md (검토 blob d65bea41b09b14faeb02f1dba606ce9f16933a33)
