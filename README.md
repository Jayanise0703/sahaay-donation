# Sahaay — Humanitarian Relief & Dispatch Atlas

Sahaay is a web platform for coordinating humanitarian relief. It brings relief campaigns, disaster needs, donations, and field distributions into one place so donors, volunteers, and administrators can work from shared information.

## What the website does

Visitors can explore relief campaigns, view disaster information, and browse the relief atlas. Donors can create an account, contribute to relief efforts, and follow their donation history. Volunteers can view field needs and record distributions. Administrators can review activity, manage requirements, and update disaster information.

The site also includes dashboards tailored to each user role and an incident view for active disaster response.

## How it works

The website interface is built with React and TypeScript. It is compiled into static HTML, CSS, and JavaScript files. A Java server delivers those files and handles the site’s `/api` requests. The Java backend uses MySQL to store project data.

Node.js is needed to build the website files. After that build, the application runs with Java, MySQL, and Apache Tomcat. The project also includes a separate Java Swing console for administrators.

## Technology stack

| Part | Technology |
|---|---|
| Backend and API | Java 11, Servlets 4.0, Gson |
| Website | React 19, TypeScript, Vite, Tailwind CSS |
| UI libraries | Motion, Lucide React |
| Database | MySQL 8, JDBC, HikariCP |
| Web server | Apache Tomcat 9 |
| Build | Maven, packaged as `ROOT.war` |
| Desktop admin console | Java Swing |

## Project structure

```text
pom.xml                         Maven build; creates target/ROOT.war
db/
  schema.sql                    Database tables
  seed.sql                      Demo data
frontend/                       React and Vite source
  src/
    api/                        API client
    components/                 Shared website components
    pages/                      Website pages
src/main/java/com/sahaay/
  config/                       Database connection helpers
  service/                      Application services
  util/                         Security and formatting utilities
  web/                          API servlet and React route fallback
  swing/                        Desktop admin console
src/main/resources/
  db.properties.example         Example database settings
src/main/webapp/                Built website files served by Tomcat
```

## Requirements

- JDK 11 or newer
- Maven 3.8 or newer
- MySQL 8.0 or newer
- Apache Tomcat 9
- Node.js 20 or newer, for building the website

## Run locally on Windows

Run these commands from the project folder.

### 1. Create and initialize the database

```powershell
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS ngo_db;"
Get-Content db\schema.sql | mysql -u root -p ngo_db
Get-Content db\seed.sql | mysql -u root -p ngo_db
```

**Note:** `seed.sql` clears the tables it populates. Run it only on a fresh database.

### 2. Configure the database connection

```powershell
Copy-Item src\main\resources\db.properties.example src\main\resources\db.properties
notepad src\main\resources\db.properties
```

Set your database password in `db.properties`.

These environment variables can override the file settings:

- `NGO_DB_URL`
- `NGO_DB_USER`
- `NGO_DB_PASSWORD`

Optional settings:

- `SESSION_SECRET` — signing key for tokens
- `SAHAAY_TZ` — time zone for incident labels; defaults to `Asia/Kolkata`

Keep database passwords and signing keys private. Do not commit them to GitHub.

### 3. Build the website

From the project folder:

```powershell
Set-Location frontend
npm install
npm run build
Copy-Item -Recurse -Force dist\* ..\src\main\webapp\
Set-Location ..
```

### 4. Build the Java application

```powershell
mvn clean package
```

Maven creates `target\ROOT.war`.

### 5. Deploy to Tomcat

Copy `target\ROOT.war` into Tomcat’s `webapps` folder, then start Tomcat. If an older Sahaay deployment is present, stop Tomcat and replace the existing `ROOT` deployment first.

For Tomcat installed at `C:\tomcat`:

```powershell
Copy-Item target\ROOT.war C:\tomcat\webapps\
C:\tomcat\bin\startup.bat
```

Open [http://localhost:8080/](http://localhost:8080/).

## Desktop admin console

The console uses the same MySQL database. Make sure MySQL is running and `db.properties` is configured. From the project folder, run:

```powershell
mvn package
mvn dependency:copy-dependencies -DoutputDirectory=target\lib
java -cp "target\classes;target\lib\*" com.sahaay.swing.AdminConsole
```

## API overview

API routes begin with `/api` and return JSON. Authenticated routes require a bearer token returned by login or registration:

```text
Authorization: Bearer <token>
```

| Area | Routes |
|---|---|
| Authentication | `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/profile` |
| Public information | `GET /api/public/overview`, `GET /api/public/atlas`, `GET /api/disasters`, `GET /api/disasters/{id}` |
| Donors | `GET /api/donor/dashboard`, `POST /api/donations`, `GET /api/donor/trail` |
| Volunteers | `GET /api/volunteer/dashboard`, `POST /api/distributions`, `POST /api/field/sync` |
| Administrators | `GET /api/admin/dashboard`, `POST /api/requirements`, disaster management routes, and admin delete routes |

## Demo accounts

| Role | Username | Password |
|---|---|---|
| Admin | `admin` or `jayani` | `admin123` |
| Donor | `donor1` or `hailey` | `donor123` |
| Volunteer | `vol1` or `hazel` | `vol123` |

These accounts are for local demonstration only. Change or remove the demo credentials before making a deployment public.

## Security notes

- Passwords are stored as PBKDF2-SHA256 hashes using 120,000 iterations.
- Logged-out tokens are kept in memory and are cleared when the server restarts.
- Use private database credentials and a strong `SESSION_SECRET` in your own environment.

## License

No license file is included. Contact the project owner before reusing or distributing this project.
