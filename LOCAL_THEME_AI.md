# 로컬 AI 테마 검토

PC의 Ollama에 설치된 모델을 사용합니다. GitHub 저장소를 내려받은 뒤,
사업보고서 또는 회사 소개의 관련 부분을 UTF-8 텍스트 파일로 저장하고 실행합니다.

```powershell
ollama list
python -X utf8 suggest_themes.py 085620 --model 모델명 --evidence business.txt
```

명령의 모델명에는 실제 설치된 이름을 입력합니다. 출력 JSON의 `current_themes`에는
현재 분류가, `proposals`에는 추가·제외 제안과 입력 자료에서 인용한 근거가 나옵니다.
제안이 없으면 빈 배열을 출력합니다. 검토한 내용은 기존 테마 수정 화면에서 반영할 수 있습니다.
스크립트는 `themes.json`을 읽고 제안을 출력하며, Ollama 호출은 이 PC의 루프백 주소를 사용합니다.
