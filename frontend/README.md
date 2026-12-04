# NutriFeed AI frontend
Expo SDK 54 baseline (verify Expo Go compatibility on your phone). From repository root, on feature/frontend only, copy this frontend folder after inspecting any existing files. No backend files included.

PowerShell:
```
cd frontend
npm.cmd install
npx.cmd expo install --fix
Copy-Item .env.example .env
npx.cmd expo start --clear
```
Scan QR with compatible Expo Go. For live mode edit .env: set EXPO_PUBLIC_API_URL to backend laptop LAN IP and EXPO_PUBLIC_USE_MOCK=false. Backend must bind 0.0.0.0:8001; same network. Restart Expo after changes. Never commit .env.

## Contract handoff
Confirmed formulation request/response in src/api.ts. Other proposed contracts: GET /ingredients returns Ingredient[]; POST /scan multipart field file returns Scan; POST /requirements accepts Animal directly, returns JSON; POST /explain accepts {formulation,language}, returns {explanation:string}; GET /health returns {status:string}. Livin must confirm paths, wrappers, IDs and field names. Conservative mode intentionally disabled pending capability contract. Mock mode deliberately returns no scientifically validated ration; it exercises navigation and infeasible state, not successful optimization. Hindi localization is partial. No persistent history. No device testing performed. Confirm AI assistance is permitted by event rules.

## Git handoff (only after approval)
From repository root: git status; git branch --show-current; git add frontend/; git diff --cached --stat; git commit -m "feat: implement NutriFeed mobile frontend"; git push -u origin feature/frontend. Open pull request to main. Do not force push.

## Language selector
English, Tamil and Hindi UI labels are available from the globe icon on every screen. Dynamic backend content and some messages remain untranslated. Tamil requests use English on the backend until Tamil support is confirmed. No backend schema change is required.
