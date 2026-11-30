# 인프라 드릴

Network, Linux, Kubernetes, OpenShift를 연습하는 한국어 사지선다 퀴즈입니다. 각 문제의 정답 확인 화면에서 해설, 확인 방법, 관련 공식 문서를 볼 수 있습니다.

```bash
python3 -m http.server 8000 --directory dist
```

[로컬 사이트](http://localhost:8000)에서 실행합니다. 즐겨찾기와 학습 기록은 사용하는 브라우저에 저장됩니다.

문제는 `dist/questions.js`와 `dist/more-questions.js`에 있습니다. 기존 즐겨찾기와 학습 기록이 같은 문제를 가리키도록 새 문항은 문제 은행 끝에 추가합니다.
