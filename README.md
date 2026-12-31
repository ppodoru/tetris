# 🎮 NEON TETRIS — Modern 1v1 Battle & Solo Arcade

현대적인 테트리스 가이드라인(SRS+, 7-Bag, T-Spin, Back-to-Back, Combo, Garbage Cancel)을 충실히 구현하고, **QHD/4K 데스크톱부터 아이폰 풀스크린 터치 PWA까지** 매끄럽게 즐길 수 있도록 만든 React + TypeScript 웹 테트리스 게임입니다.

👉 **[지금 바로 플레이하기 (GitHub Pages)](https://ppodoru.github.io/tetris/)**  
*별도 서버 설치 없이 브라우저에서 솔로 모드, 4단계 AI 대전, 6단계 마스터 튜토리얼, 그리고 **WebRTC(PeerJS) P2P 1:1 온라인 대전**까지 바로 즐길 수 있습니다.*

---

## ✨ 주요 특징

- **5가지 게임 모드**: `VS AI 배틀 (4단계 난이도)` · `40L 스프린트` · `마라톤` · `온라인 1v1 대전 (P2P / 로컬 서버)` · `6단계 인터랙티브 마스터 튜토리얼`
- **현대 배틀 테트리스 규칙 완비**: SRS+ (시계/반시계/**180° 회전**), Fisher-Yates 공정 7-Bag, T-Spin / Mini T-Spin 3-코너 판정, B2B, 콤보, Perfect Clear, 가비지 상쇄(Cancel), 500ms Lock Delay
- **프로 수준 비주얼 & 타격감**:
  - QHD/4K 고해상도 동적 보드 스케일링 + HiDPI(`devicePixelRatio`) 선명 렌더링
  - 인터랙티브 사이버 배경(원근 그리드, 테트로미노 실루엣, 라인 클리어 펄스, 위험 비네팅, 배틀 공격 에너지 빔)
  - 하드 드롭 수직 잔상 & 보드 바운스, 착지 플래시, 라인 클리어 분쇄 파티클, 콜아웃 팝업, 화면 흔들림
- **내장 Web Audio 사운드 엔진**: 외부 오디오 URL 없이 100% 브라우저 Web Audio API로 합성한 제로 레이턴시 SFX(콤보별 음정 상승 포함) + 레벨 가속 칩튠 BGM + iOS 백그라운드 복귀 오디오 자동 복구
- **통합 5탭 리더보드 & P2P 자동 병합 (Gossip Sync)**: 1v1(ELO) · 40L · 마라톤 · VS AI · 최근 전적을 통합 관리하며, 온라인 대전 시 양쪽 리더보드가 중복 없이(CRDT) 자동 병합·전파됨
- **모바일 풀스크린 터치 & PWA 지원**: 버튼 없이 전체 화면 터치/스와이프(좌·우 양방향 회전 지원으로 모바일 T-Spin 완벽 가능), 아이폰 홈 화면 앱(PWA) 및 백그라운드 복귀 시 P2P 방 자동 재연결 지원

---

## 🕹️ 게임 모드

| 모드 | 설명 |
| :--- | :--- |
| **🤖 VS AI 배틀** | `Easy` · `Normal` · `Hard` · `Master` 4단계 난이도. 텔레포트 없이 실제 스텝별 이동/회전으로 플레이하며, Hard 이상에서는 Hold와 멀티라인 전략을 활용합니다. |
| **⚡ 40L 스프린트** | 40라인을 최단 시간 내에 클리어하는 타임어택 모드. 완료 시간과 PPS를 기록합니다. |
| **♾️ 마라톤** | 10라인마다 레벨이 올라가며 중력과 BGM 템포가 가속되는 무한 스코어 어택 모드입니다. |
| **🌐 온라인 1v1 대전** | **GitHub Pages(P2P)**에서는 6자리 방 코드 및 초대 링크(`?room=CODE`)로 서버 없이 바로 대전하고, **로컬 네트워크**에서는 Socket.IO 매칭 서버의 방 목록을 통해 대전합니다. |
| **🎓 마스터 튜토리얼** | 기본 조작 → Hold/테트리스 → 가비지 상쇄 → 콤보 → **T-Spin Double** → **Back-to-Back**까지 세팅된 보드에서 직접 깨며 익히는 6단계 실습 코스입니다. |

---

## ⚔️ 1v1 공격표 및 핵심 규칙

라인을 클리어하지 않고 블록을 놓으면 왼쪽 빨간 게이지에 대기 중인 가비지가 회색 줄로 올라옵니다(턴당 최대 8줄). 반대로 **라인을 클리어한 턴에는 가비지가 올라오지 않으며, 내 공격력만큼 대기 가비지를 먼저 상쇄**합니다.

| 기술 | 클리어 라인 | 공격력 | 비고 |
| :--- | :---: | :---: | :--- |
| **Single** | 1줄 | `0` | 콤보 유지용 |
| **Double** | 2줄 | `1` | 기본 견제 |
| **Triple** | 3줄 | `2` | 중간 공격 |
| **Tetris** | 4줄 | `4` | B2B 유지 |
| **T-Spin Mini** | 1~2줄 | `0~1` | B2B 유지 |
| **T-Spin Single** | 1줄 | `2` | B2B 유지 |
| **T-Spin Double** | 2줄 | `4` | 2줄로 테트리스급 공격 · B2B 유지 |
| **T-Spin Triple** | 3줄 | `6` | 최강 T-Spin · B2B 유지 |
| **Back-to-Back (B2B)** | 연속 | `+1` | Tetris / T-Spin 연속 성공 보너스 (점수 1.5x) |
| **Combo** | 연속 | `+1 ~ +5` | 3연속 클리어(2 COMBO)부터 누적 추가 공격 |
| **Perfect Clear** | 보드 비움 | `+10` | 보드 블록 0개 달성 시 초대형 공격 |

---

## 🏆 통합 리더보드 & P2P 자동 병합 (Gossip Sync)

- **5개 탭 통합 뷰**: `1v1 (ELO 레이팅 · 승/패 · 승률)` · `40L (최단 시간 · PPS)` · `마라톤 (최고 점수 · LV · 라인)` · `VS AI (최고 난이도 · 승수 · APM)` · `최근 전적`
- **CRDT 기반 중복 없는 병합**:
  - 각 1v1 매치에 고유 `matchId`를 부여해 합집합(Union) 병합하므로 같은 상대와 여러 번 재연결해도 절대 중복 집계되지 않습니다.
  - 솔로 기록은 최고 기록(`min 시간` / `max 점수` / 최고 AI 난이도) 기준으로 병합됩니다.
  - 온라인 대전 방에 연결되거나 경기가 종료되면 양쪽 리더보드가 자동 교환·병합되므로, **여러 플레이어와 대전할수록 제3자의 기록까지 자연스럽게 전파되어 리더보드가 풍부해집니다.**
- **초기화**: `설정 → 오디오 · 화면` 탭 하단의 **리더보드 기록 초기화** 버튼에서 초기화할 수 있습니다.

---

## ⌨️ 조작 가이드

### PC (키보드 — 설정에서 모든 키 및 DAS/ARR/SDF 감도 커스터마이징 가능)

| 동작 | 기본 키 |
| :--- | :--- |
| **좌 / 우 이동** | `←` / `→` 또는 `A` / `D` *(최신 방향 우선 DAS/ARR 지원)* |
| **소프트 드롭** | `↓` 또는 `S` *(SDF 최대 설정 시 바닥 즉시 낙하)* |
| **시계 방향 회전 (CW)** | `↑` / `W` / `X` |
| **반시계 방향 회전 (CCW)** | `Z` |
| **180° 회전** | `Q` |
| **하드 드롭** | `Space` / `Enter` |
| **홀드 (Hold)** | `Shift` / `C` |
| **일시정지 / 메뉴** | `Esc` / `P` |

### 모바일 (풀스크린 터치 전용 제스처)

| 제스처 | 동작 |
| :--- | :--- |
| **화면 왼쪽 반 짧게 탭** | 반시계 방향 회전 (`↺`) |
| **화면 오른쪽 반 짧게 탭** | 시계 방향 회전 (`↻`) |
| **좌 / 우 드래그** | 한 칸씩 이동 |
| **아래로 천천히 드래그** | 소프트 드롭 |
| **아래로 빠르게 플릭** | 하드 드롭 |
| **위로 스와이프** | 홀드 (Hold) |

> **아이폰 홈 화면 앱(PWA) 설치**: Safari에서 [https://ppodoru.github.io/tetris/](https://ppodoru.github.io/tetris/) 접속 → 하단 공유 버튼 → **「홈 화면에 추가」**를 누르면 주소창 없는 전체 화면 앱으로 실행됩니다. 방 생성 후 카톡 등으로 초대 링크를 보내고 돌아와도 같은 방 코드로 자동 재연결됩니다.

---

## 🏗️ 프로젝트 구조

```text
tetris/
├── .github/workflows/deploy.yml   # main 푸시 시 GitHub Pages 자동 빌드·배포
├── public/
│   ├── manifest.webmanifest       # PWA 매니페스트
│   ├── apple-touch-icon.png       # iOS 홈 화면 아이콘 (180x180)
│   ├── icon-192.png / icon-512.png
├── server.js                      # 로컬 네트워크용 Socket.IO 매칭 & v2 리더보드 서버 (포트 3001)
├── src/
│   ├── constants.ts               # SRS+ 킥 테이블(180° 포함), 난이도, 중력 곡선, 기본 설정
│   ├── engine.ts                  # 핵심 테트리스 엔진 (물리, T-Spin, 가비지, 점수, 시나리오 로더)
│   ├── ai.ts                      # 4단계 휴리스틱 AI (스텝별 자연 이동 & Hold 활용)
│   ├── sound.ts                   # Web Audio API 신스 효과음 & 칩튠 BGM (iOS 자동 복구 포함)
│   ├── p2p.ts                     # PeerJS WebRTC P2P 클라이언트 (백그라운드 자동 재연결 & Gossip 동기화)
│   ├── leaderboard.ts             # 통합 v2 리더보드 저장소, ELO 계산, CRDT 병합 로직
│   ├── tutorial.ts                # 6단계 인터랙티브 튜토리얼 시나리오 & 1v1 공격표 데이터
│   ├── storage.ts                 # 키 바인딩, DAS/ARR/SDF, 비주얼 설정 영속화 및 포맷 유틸
│   ├── App.tsx                    # 메인 게임 루프, 입력/제스처 처리, 네트워크 & 상태 통합
│   ├── App.css / index.css        # QHD 반응형, 모바일 풀스크린, iOS 26 PWA 대응 다크 네온 스타일
│   └── components/
│       ├── TetrisBoard.tsx        # HiDPI Canvas 60fps 렌더링, 파티클/트레일/콜아웃/미니 상대보드
│       ├── BackgroundCanvas.tsx   # 인터랙티브 사이버 배경 캔버스 & 배틀 공격 에너지 빔
│       ├── StartMenu.tsx          # 풀스크린 홈 런처 & 온라인 방 생성/참가 로비
│       ├── LeaderboardPanel.tsx   # 5개 탭 통합 리더보드 UI
│       ├── TutorialGuide.tsx      # 튜토리얼 미션 패널 & 1v1 공격표 모달
│       ├── SettingsModal.tsx      # 키 바인딩, DAS/ARR/SDF, 오디오/배경, 리더보드 초기화
│       ├── PauseModal.tsx         # 일시정지 / 매치 메뉴 모달
│       ├── GameOverModal.tsx      # 상세 경기 통계 & 양쪽 동의 리매치 모달
│       └── Icons.tsx              # 커스텀 네온 SVG 벡터 아이콘 세트
└── vite.config.ts                 # Vite 설정 및 `/socket.io` 백엔드 프록시
```

---

## 🚀 로컬 실행 및 배포

### 1. 개발 환경 실행
```bash
# 의존성 설치
npm install

# 프론트엔드(5173) + Socket.IO 백엔드(3001) 동시 실행
npm run dev:all
```
- 로컬 접속: `http://localhost:5173`
- 같은 Wi-Fi 모바일 접속: 터미널에 표시되는 `Network: http://<내부IP>:5173`

*(솔로·AI·튜토리얼·P2P 모드만 테스트할 경우 `npm run dev`만으로 실행할 수 있습니다.)*

### 2. 빌드 및 코드 품질 검사
```bash
npm run lint     # ESLint 검사
npm run build    # TypeScript 컴파일 및 Vite 프로덕션 빌드
```

### 3. 배포 (GitHub Pages)
- `main` 브랜치에 `git push`하면 `.github/workflows/deploy.yml`이 자동으로 빌드하여 GitHub Pages에 배포합니다.
- 수동 배포가 필요하면 `npm run deploy` (`gh-pages -d dist`)도 사용할 수 있습니다.
