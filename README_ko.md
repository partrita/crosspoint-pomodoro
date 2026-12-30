# CrossPoint용 뽀모도로 타이머

[![GitHub Release](https://img.shields.io/github/v/release/partrita/crosspoint-pomodoro)](https://github.com/partrita/crosspoint-pomodoro/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

[English](README.md) | **한국어**

CrossPoint 전자책 리더기(**Xteink X3, X4, X4 Pro**)용 뽀모도로 타이머 플러그인입니다.
집중 25분, 짧은 휴식 5분, 집중 4회마다 긴 휴식 15분.

브라우저 WebUI 플러그인(`plugin.js`)으로 동작합니다. 휴대폰이나 컴퓨터 브라우저에서
플러그인 페이지를 열어 두면 타이머가 실행됩니다. 펌웨어 재빌드, 계정, 네트워크 호출이 필요 없습니다.

## 설치

### Plugin Hub

리더기에서 **Settings → Connectivity → Plugins**를 켠 뒤 홈 화면의 **Plugins**에서
**Pomodoro Timer**를 설치하세요.

### SD 카드 수동 설치

`pomodoro.crosspoint-plugin/` 폴더를 SD 카드의 다음 위치 중 하나로 복사합니다:

- `/.crosspoint/plugins/pomodoro/` (우선순위 1순위)
- `/plugins/pomodoro/`

이후 **Settings → Connectivity → Plugins**를 켜고 홈 화면의 **Plugins**에서 실행합니다.

## 동작

| 단계 | 시간 |
| --- | --- |
| 집중 | 25분 |
| 짧은 휴식 | 5분 |
| 긴 휴식 (집중 4회마다) | 15분 |

- 시작 / 일시정지 / 초기화 / 건너뛰기, 단계 종료 시 고대비 화면 배너·탭 제목 알림 (전자책 리더기에 스피커가 없으므로 소리 없이 동작)
- 기기 시계(`Date.now()`) 기준이므로 브라우저 백그라운드 제한에도 시간이 밀리지 않습니다
- `localStorage`에 저장되어 페이지를 새로고침해도 이어집니다
- 전자책 화면에 맞춘 고대비 흑백 UI
- `innerHTML` 미사용, 외부 스크립트·네트워크 요청 없음

## 개발

```bash
node --check pomodoro.crosspoint-plugin/plugin.js
node --test tests/*.mjs
```

설치 대상은 `pomodoro.crosspoint-plugin/` 폴더이며, 테스트와 개발 문서는 그 바깥에 둡니다.

## 라이선스

MIT — [LICENSE](LICENSE) 참고.
