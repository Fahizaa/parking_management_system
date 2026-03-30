
# Parking Management System (Express + MySQL)

Simple full-stack microproject.

## Database Setup (MySQL)

1. Create DB (example):
   - `CREATE DATABASE parking_system;`
   - `USE parking_system;`
2. Run: `parking-system/database/schema.sql`
3. Upgrade to dual-portal + slot sizing (recommended):
   - Run: `parking-system/database/schema_v2.sql`

## Backend Run

From `parking-system/backend`:

```powershell
npm install
npm start
```

Open:
- `http://localhost:3000/login.html`
- `http://localhost:3000/user-login.html`

## Configure MySQL Credentials

Edit `parking-system/backend/db.js`:
- `host`, `user`, `password`, `database`

Default admin (change for demo):
- `admin` / `admin123`

Default user (change for demo):
- `user` / `user123`
=======
# parking_management_system
