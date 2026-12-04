# NutriFeed AI — integrated reference-data edition
Team MindBot | V-NEST | Decision-support prototype, not a validated feeding prescription.

## Windows quick start (two PowerShell terminals)
Extract ZIP. In terminal 1, from project root:
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```
API docs: http://localhost:8000/docs
Terminal 2, from project root:
```powershell
cd frontend
Copy-Item .env.example .env
npm.cmd ci
npx.cmd expo start --web
```
For Expo Go, replace localhost in frontend/.env with the backend computer's LAN IPv4 address (ipconfig), connect both devices to the same network, and run `npx.cmd expo start --clear`. Allow local network access through firewall. Existing SDK 58 and lockfile retained; Expo Go must match. Frontend install/build and device testing were not performed in this environment.

## Deployment
Backend: `docker build -t nutrifeed backend` then `docker run -p 8000:8000 -e CORS_ORIGINS=https://your-web-domain.example nutrifeed`. Set EXPO_PUBLIC_API_URL to the HTTPS backend URL before building frontend (`npx expo export --platform web`); host dist on a static host with SPA fallback. Configure HTTPS and production origins, rate limiting, logging and monitoring before public use. No secrets in frontend. No user accounts or durable storage implemented.

## Data and API
`backend/app/data/reference` holds original four JSON datasets. `reference/` holds original workbook, PDF, CSVs and demo scenarios for audit. Runtime uses JSON v0.1.0; the PDF contains different starter values and is not silently merged. The workbook and CSVs are retained as supplied, not independently reconciled. `/v1/catalog` joins 36 ingredients, price ranges and seasonal availability by ID. `/v1/requirements` GET exposes 196 reference rows; POST calculates supported cow requirements. `/v1/formulate` uses TDN, not fabricated ME conversions. Old `/demo` routes remain synthetic and are not used by normal frontend flows.

Optimizer uses daily as-fed availability (not total stock), budget, DM, CP, TDN, NDF, roughage, concentrate, tree-leaf and individual inclusion constraints. Conservative mode uses low nutrient bounds for minima and high bounds for maxima; it can be infeasible. Mineral/salt supplements excluded from solver and cost; no mineral/vitamin adequacy claim. Only confirmed adult lactating cows in supported model range. Prices and availability are Rajasthan estimates, not live nationwide data. Camera selection remains manual confirmation, not AI inference. English/Hindi/Tamil existing UI translations are partial; new catalogue includes Hindi ingredient names.

## Verification
`cd backend; python -m pytest -q` — 22 tests passed in the build environment. Includes catalogue join, scope rejection, feasible candidate, zero budget and flagged stock. Frontend visual rendering, npm dependency installation, deployment and field validation remain outstanding.
