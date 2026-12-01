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
- 평일 15:50·20:35 KST에 GitHub Actions가 수집·배포합니다. GitHub 스케줄은 지연될 수 있습니다. Actions의 'Run workflow'에서 수동 실행할 수 있습니다.
- 수집 실패 시 마지막 정상 결과를 보존하고 update-status.json에 실패를 기록합니다. 과거 거래일 자료를 오늘 자료로 바꾸어 표시하지 않습니다.
- 공개 웹 시세는 보장된 증권사 API가 아닙니다. 실제 데이터의 세션·수정주가 기준 때문에 키움 HTS와 결과가 다를 수 있습니다. HTS와의 완전 일치를 주장하지 않습니다.
- 휴장일 실행은 공급처의 최신 관측일을 그대로 표시합니다. 거래대금 누락이나 부분 수집은 미확인/부분 결과로 표시합니다.
- CSV 직접 판정은 로컬 브라우저에서만 실행하며 파일을 업로드하지 않습니다. 가격·거래대금 단위는 원입니다.

## 실행 및 검증

별도 패키지 설치 없이 Python 3.12+와 Node.js 22+를 사용합니다.

```sh
python -m http.server 8080
python scan.py
python -m unittest discover -s tests -p 'test_*.py' -v
node --test tests/engine.test.js
```

## 설계 참고

판정식은 사용자의 키움 이미지 및 기존 500b_leader_system의 scanner/five_hundred_bar.py와 대조했습니다. 설계·구현 분해·에러 경계 검토는 affaan-m/ECC의 planner와 architect 문서를 참고했습니다. 외부 에이전트 패키지를 전역 설치하지 않았습니다.

- https://github.com/affaan-m/ECC/blob/main/agents/planner.md (검토 blob e9e282f54d5ea8dbecae31d00c8647960c089f05)
- https://github.com/affaan-m/ECC/blob/main/agents/architect.md (검토 blob d65bea41b09b14faeb02f1dba606ce9f16933a33)
