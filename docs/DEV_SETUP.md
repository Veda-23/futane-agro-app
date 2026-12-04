# Futane Agro ERP — Developer Laptop Setup (< 30 Minutes)

## Prerequisites
- **Java 17** (`java -version`)
- **Node.js 18+** (`node -v`)
- **PostgreSQL 16** running on `127.0.0.1:5432` (`psql --version`)
- **Git**

## Step-by-Step Setup
1. **Clone & Enter Repo**:
   ```powershell
   git clone <repo-url> futane-agro-app
   cd futane-agro-app
   ```
2. **Create `.env` from template** (never commit `.env`):
   ```powershell
   copy .env.example .env
   ```
   Fill in `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET` (64+ chars), `ENCRYPTION_KEY` (32 chars), and test `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`.
3. **Install Frontend Dependencies**:
   ```powershell
   cd frontend
   npm ci
   cd ..
   ```
4. **Build Frontend & Backend (`lite` low-RAM limits)**:
   ```powershell
   cd frontend && npm run build:uat && cd ..
   cd backend && .\mvnw.cmd package -DskipTests -B && cd ..
   ```
5. **Run in `lite` Profile**:
   - Either double-click **`quick-start.bat`** (Option 2: Native Local Launch), or start manually:
   ```powershell
   java -Xms256m -Xmx512m -jar backend\target\futane-agro-app-*.jar --spring.profiles.active=lite --server.port=8081
   node scripts\lightweight-server.js
   ```
6. **Verify**:
   - Open `http://127.0.0.1:4300` or run `node scripts\smoke-test.mjs`.
