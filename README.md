# 메모리 카드 (Vite + Tauri + Supabase)

8쌍 카드 맞추기 게임. 웹(Vite)과 데스크톱(Tauri)을 지원하며, 점수는 Supabase에 저장됩니다.

## Supabase(점수·리더보드)

1. [Supabase](https://supabase.com) 프로젝트를 준비하고, `public.memory_card_scores` 테이블이 있어야 합니다.
2. 프로젝트 루트에 `.env` 파일을 만들고 [`.env.example`](.env.example)을 참고해 다음만 채웁니다.
   - `VITE_SUPABASE_URL` — Project URL  
   - `VITE_SUPABASE_ANON_KEY` — **anon public** 키 (Settings → API)  
3. **`.env`는 Git에 커밋하지 마세요.** (`.gitignore`에 포함)  
4. `npm run dev` 또는 `npm run build:web` 직전에 `scripts/generate-supabase-config.mjs`가 실행되어 **`src/supabase-config.js`가 자동 생성**됩니다(로컬 `.env` / CI·Vercel의 `VITE_*` 을 읽음). 이 파일에는 익명 키가 들어갈 수 있으므로 **`.gitignore`에 포함**되어 있으며 저장소에 올리지 않습니다.  
5. 수동 갱신: `npm run generate:supabase`  
6. Vercel 배포 시: Project → **Environment Variables**에 위 두 변수를 같은 이름으로 넣고 다시 배포하세요(빌드 시 위 스크립트가 env를 읽어 동일한 파일을 생성).  
7. `service_role` 키는 **절대** 프론트/`.env`에 넣지 마세요.

## 로컬 실행

```bash
npm install
# .env 에 VITE_SUPABASE_* 설정 후
npm run dev
```

브라우저: <http://localhost:1420> (Vite 기본)  
(환경 변수가 없으면 게임은 되지만 **점수 저장·리더보드**는 비활성됩니다.)

데스크톱: Rust/C++ 도구체인 설치 후 `npm run tauri:dev` ([Tauri 사전 요구](https://v2.tauri.app/start/prerequisites/))

## GitHub에 올리기

1. [GitHub](https://github.com/new)에서 **새 저장소**를 만듭니다. (빈 저장소, README는 추가하지 않아도 됩니다.)

2. 이 폴더(`memory-card` 프로젝트 루트)에서:

```bash
git init
git add .
git commit -m "Initial commit: memory card game"
git branch -M main
git remote add origin https://github.com/<사용자명>/<저장소이름>.git
git push -u origin main
```

이미 `git`이 있다면 `git init`은 생략하고 `remote` / `push`만 하시면 됩니다.

## Vercel로 배포 (웹)

1. [Vercel](https://vercel.com)에 로그인 → **Add New** → **Project** → **Import**에서 위 GitHub 저장소를 선택합니다.
2. **Root Directory**는 이 `package.json`이 있는 폴더를 가리키게 합니다. (저장소를 이 프로젝트 폴더만 푸시했다면 그대로 두면 됩니다.)  
   `cursor_1` 같은 **상위 폴더 전체**를 푸시한 경우, Vercel에서 **Root Directory**를 `card`로 지정하세요.
3. 프레임워크는 **Vite**로 잡힌다고 가정해도, 이 저장소는 기본 `npm run build`가 Tauri이므로 아래는 자동이거나 수동으로 맞춥니다.  
   이 레포 루트에 [`vercel.json`](vercel.json)이 있으면 **Build Command** = `npm run build:web`, **Output** = `dist`가 사용됩니다.
4. [Environment Variables](https://vercel.com/docs/projects/environment-variables)에 `VITE_SUPABASE_URL`·`VITE_SUPABASE_ANON_KEY`를 **반드시** 등록합니다. (이 저장소에는 키를 넣지 않으므로, 없으면 프로덕션에서 Supabase가 연결되지 않습니다.)
5. **Deploy** 누르면 빌드 후 URL이 발급됩니다.

### 수동으로 빌드 설정이 필요할 때

- **Build Command:** `npm run build:web`
- **Output Directory:** `dist`
- **Install Command:** `npm install`

## 주의

- **`.env` / `.env.*`** 는 Git에 올리지 마세요 (`.env.example`만 공개). Supabase **anon** 키는 클라이언트에 쓰는 용도이며, `service_role` 키는 백엔드 전용입니다.
- **웹**은 Vercel, **PC 앱**은 `npm run tauri:build`로 로컬/CI에서 `exe`/`msi`를 만듭니다. Vercel은 Tauri 데스크톱 빌드용이 아닙니다.
