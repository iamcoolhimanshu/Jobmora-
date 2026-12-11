# Jobmora Backend (Spring Boot 3.3 + Java 17 + MySQL 8)

Clean, layered REST API powering the **Jobmora** job portal.

## Package Structure
```text
com.jobapp
├── config        (SecurityConfig, JwtUtil, JwtFilter, DataSeeder)
├── controller    (AuthController, UserController, JobController, ApplicationController, RecruiterController, NotificationController, AdminController)
├── service       (AuthService, UserService, JobService, ApplicationService, RecruiterService, NotificationService, AdminService)
├── repository    (UserRepository, CompanyRepository, JobRepository, JobSpecification, ApplicationRepository, SavedJobRepository, NotificationRepository)
├── entity        (User, Company, Job, Application, SavedJob, Notification, Role, JobType, ApplicationStatus)
├── dto           (Request & Response DTOs)
└── exception     (ApiException, GlobalExceptionHandler)
```

## Prerequisites
- **Java 17+**
- **Apache Maven 3.9+**
- **MySQL 8.0+** running on `localhost:3306`

## Configuration
All settings in `src/main/resources/application.properties` support environment variable overrides with sensible defaults:

| Environment Variable | Default | Description |
|---|---|---|
| `SERVER_PORT` | `8080` | HTTP server port |
| `DB_URL` | `jdbc:mysql://localhost:3306/job_application?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC` | MySQL JDBC URL |
| `DB_USERNAME` | `root` | MySQL username |
| `DB_PASSWORD` | `root` | MySQL password |
| `JWT_SECRET` | `JobmoraSuperSecretJwtSigningKeyForProductionUse2026!` | HS256 signing secret (min 32 chars) |
| `JWT_EXPIRATION_MS` | `86400000` | JWT lifetime (24 hours) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Allowed frontend origin |

## Running the Backend

1. Make sure MySQL 8 is running and set your database credentials if different from `root` / `root`:
   ```powershell
   $env:DB_USERNAME="root"
   $env:DB_PASSWORD="your_mysql_password"
   ```
2. Start the server from `D:\job-application\backend`:
   ```powershell
   mvn spring-boot:run
   ```
3. On first startup, `DataSeeder` automatically creates:
   - **Admin**: `admin@jobapp.com` / `Admin@123`
   - **Recruiter 1**: `recruiter1@jobapp.com` / `Recruiter@123` (RazorScale Technologies)
   - **Recruiter 2**: `recruiter2@jobapp.com` / `Recruiter@123` (CloudPulse AI)
   - **Job Seeker**: `seeker@jobapp.com` / `Seeker@123`
   - **8 sample jobs**, companies, a sample application, and starter notifications.

## Running Automated Verification Tests
```powershell
mvn test
```
