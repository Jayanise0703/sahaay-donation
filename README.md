# Sahaay: Humanitarian Relief & Dispatch Atlas (pure Java backend)

The backend is Java. The browser UI is the original React screens, unchanged; it is built once
into static HTML/CSS/JS, and the Java server serves those files.

| Layer | Technology |
|---|---|
| Backend | Java 11, Servlets 4.0 (`/api/*`), JSON with Gson |
| Database | MySQL 8, JDBC, HikariCP connection pool |
| Web server | Apache Tomcat 9 |
| Build | Maven, packaged as `ROOT.war` |
| Browser UI | The original React screens, built to static files (HTML, CSS, JavaScript) |
| Desktop app | Java Swing admin console (`com.sahaay.swing.AdminConsole`) |

## Project layout

```
pom.xml                         Maven WAR build (produces target/ROOT.war)
db/schema.sql                   MySQL tables (run first)
db/seed.sql                     Demo data (run second, on an empty schema)
src/main/java/com/sahaay/
  config/     Db (HikariCP + JDBC helpers), DataAccessException
  util/       Fmt (number/date helpers), Security (PBKDF2 passwords, signed tokens)
  service/    AuthService, CatalogService, FieldService, AdminService, DisasterService, AtlasService
  web/        ApiServlet (all /api routes), SpaFallbackFilter (React client routes)
  swing/      AdminConsole (desktop admin app)
src/main/resources/db.properties.example
src/main/webapp/                Put the built frontend here (see step 3)
frontend/                       React/Vite source for the UI (unchanged screens)
```

## Requirements

- JDK 11 or newer
- Maven 3.8+
- MySQL 8.0+
- Apache Tomcat 9 (64-bit zip)
- Node.js 20+ (only to build the frontend once)

## 1. Create the database

```powershell
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS ngo_db;"
Get-Content db\schema.sql | mysql -u root -p ngo_db
Get-Content db\seed.sql | mysql -u root -p ngo_db
```

`seed.sql` clears the tables it fills, so run it only on a fresh schema.

## 2. Configure the database connection

```powershell
Copy-Item src\main\resources\db.properties.example src\main\resources\db.properties
notepad src\main\resources\db.properties      # set jdbc.password
```

The environment variables `NGO_DB_URL`, `NGO_DB_USER` and `NGO_DB_PASSWORD` override the file.
Optional: `SESSION_SECRET` (token signing key) and `SAHAAY_TZ` (time zone for incident labels,
default `Asia/Kolkata`).

## 3. Build the frontend once

```powershell
cd frontend
npm install
npm run build
Copy-Item -Recurse -Force dist\* ..\src\main\webapp\
cd ..
```

This is the only step that uses Node. After it, the server runs on Java alone.

## 4. Build the WAR

```powershell
mvn clean package
```

This creates `target\ROOT.war`.

## 5. Deploy and run on Tomcat

```powershell
Remove-Item -Recurse -Force C:\tomcat\webapps\ROOT, C:\tomcat\webapps\ROOT.war -ErrorAction SilentlyContinue
Copy-Item target\ROOT.war C:\tomcat\webapps\
C:\tomcat\bin\startup.bat
```

Open **http://localhost:8080/**

Demo logins (same as the original app):

| Role | Username | Password |
|---|---|---|
| Admin | `admin` (or `jayani`) | `admin123` |
| Donor | `donor1` (or `hailey`) | `donor123` |
| Volunteer | `vol1` (or `hazel`) | `vol123` |

## Desktop admin console (Swing)

Requires MySQL running and `db.properties` set. Run from the project folder after `mvn package`:

```powershell
mvn dependency:copy-dependencies -DoutputDirectory=target\lib
java -cp "target\classes;target\lib\*" com.sahaay.swing.AdminConsole
```

## API

All routes are under `/api` and return JSON. Authenticated routes take
`Authorization: Bearer <token>`, which the login and register routes return.

Auth: `POST /auth/login`, `POST /auth/register`, `POST /auth/logout`, `GET /auth/me`, `PUT /auth/profile`
Public: `GET /public/overview`, `GET /public/atlas`, `GET /disasters`, `GET /disasters/{id}`
Donor: `GET /donor/dashboard`, `POST /donations`, `GET /donor/trail`
Volunteer: `GET /volunteer/dashboard`, `POST /distributions`, `POST /field/sync`
Admin: `GET /admin/dashboard`, `POST /requirements`, `DELETE /admin/{donation|requirement|distribution}/{id}`,
`POST /disasters`, `POST /disasters/{id}/needs`, `POST /disasters/{id}/close`

## Notes

- Passwords are stored as PBKDF2-SHA256 hashes (120,000 iterations). The seed data hashes them when generated.
- Logged-out tokens are remembered in memory, so they are forgotten when the server restarts. Tokens
  issued before a restart stay valid until the server restarts.
- The seed data is fixed at generation time, so dates such as "declared 9 Dec" age as time passes.
- Deleting a donation keeps its delivery records but clears their link to the donation (a foreign key rule).
- Offline field entries are saved through `POST /field/sync`, and each one is checked separately.
- The original in-memory store and its Express server are no longer part of the project.
