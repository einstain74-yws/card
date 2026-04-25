# 메모리 카드 (Vite + Tauri + Supabase)

8쌍 카드 맞추기 게임. 웹(Vite)과 데스크톱(Tauri)을 지원하며, 점수는 Supabase에 저장됩니다.

## 로컬 실행

```bash
npm install
npm run dev
```

브라우저: <http://localhost:1420> (Vite 기본)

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
4. (선택) [Project Settings](https://vercel.com/docs/projects/environment-variables) → **Environment Variables**에 Supabase를 덮어쓸 때:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`  
   (코드에 기본 프로젝트 URL/anon 키가 있어 **없어도** 동작합니다. 본인 프로젝트로 바꿀 때만 넣으면 됩니다.)
5. **Deploy** 누르면 빌드 후 URL이 발급됩니다.

### 수동으로 빌드 설정이 필요할 때

- **Build Command:** `npm run build:web`
- **Output Directory:** `dist`
- **Install Command:** `npm install`

## 주의

- **`.env`는 Git에 올리지 마세요** (이미 `.gitignore`에 포함). Supabase 키는 Vercel 대시보드에만 넣는 것이 안전합니다.
- **웹**은 Vercel, **PC 앱**은 `npm run tauri:build`로 로컬/CI에서 `exe`/`msi`를 만듭니다. Vercel은 Tauri 데스크톱 빌드용이 아닙니다.
