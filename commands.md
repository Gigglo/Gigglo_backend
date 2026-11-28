# Gigglo Backend — Project Commands

Quick reference for all commands used in this project.

---

## 1. Setup & Dependencies

```powershell
# Install all dependencies
npm install
```

Make sure `.env` exists in the project root with:

```env
PORT=3000
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public"
```

---

## 2. Running the Server

```powershell
# Run in development (auto-reloads on file changes)
npx tsx watch src/server.ts

# Run once without watch mode
npx tsx src/server.ts
```

---

## 3. TypeScript Type-Checking & Build

```powershell
# Type-check without emitting files
npx tsc --noEmit

# Compile TypeScript to ./dist
npx tsc

# Run the compiled JavaScript build
node dist/server.js
```

---

## 4. Prisma & Database (PostgreSQL)

```powershell
# Generate Prisma Client (run after changing prisma/schema.prisma)
npx prisma generate

# Create and apply a new migration (development)
npx prisma migrate dev --name init

# Apply existing migrations (production)
npx prisma migrate deploy

# Push schema changes directly without creating migration files
npx prisma db push

# Introspect an existing database into prisma/schema.prisma
npx prisma db pull

# Validate prisma/schema.prisma
npx prisma validate

# Open Prisma Studio (visual database browser)
npx prisma studio
```

---

## 5. Testing API Endpoints

Assuming the server is running on `http://localhost:3000`:

### PowerShell (`Invoke-RestMethod`)

```powershell
# Health check
Invoke-RestMethod http://localhost:3000/health

# Get all jobs
Invoke-RestMethod http://localhost:3000/api/jobs

# Get jobs with minimum budget filter
Invoke-RestMethod "http://localhost:3000/api/jobs?minBudget=1000"

# Get job by ID
Invoke-RestMethod http://localhost:3000/api/jobs/1

# Create a new job
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/jobs -ContentType "application/json" -Body '{"title":"Mobile App","budget":3000}'

# Update a job
Invoke-RestMethod -Method Patch -Uri http://localhost:3000/api/jobs/1 -ContentType "application/json" -Body '{"title":"Updated Website","budget":2500}'

# Delete a job
Invoke-RestMethod -Method Delete -Uri http://localhost:3000/api/jobs/1
```

### curl

```bash
# Health check
curl http://localhost:3000/health

# Get all jobs
curl http://localhost:3000/api/jobs

# Get jobs with minimum budget filter
curl "http://localhost:3000/api/jobs?minBudget=1000"

# Get job by ID
curl http://localhost:3000/api/jobs/1

# Create a new job
curl -X POST http://localhost:3000/api/jobs -H "Content-Type: application/json" -d "{\"title\":\"Mobile App\",\"budget\":3000}"

# Update a job
curl -X PATCH http://localhost:3000/api/jobs/1 -H "Content-Type: application/json" -d "{\"title\":\"Updated Website\",\"budget\":2500}"

# Delete a job
curl -X DELETE http://localhost:3000/api/jobs/1
```

