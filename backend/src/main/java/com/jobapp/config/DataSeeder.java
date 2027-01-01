package com.jobapp.config;

import com.jobapp.entity.Application;
import com.jobapp.entity.ApplicationStatus;
import com.jobapp.entity.Company;
import com.jobapp.entity.Job;
import com.jobapp.entity.JobType;
import com.jobapp.entity.Notification;
import com.jobapp.entity.Role;
import com.jobapp.entity.User;
import com.jobapp.repository.ApplicationRepository;
import com.jobapp.repository.CompanyRepository;
import com.jobapp.repository.JobRepository;
import com.jobapp.repository.NotificationRepository;
import com.jobapp.repository.UserRepository;
import com.jobapp.service.FileStorageService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Optional demo data seeder. Disabled by default (app.seed.enabled=false) so production databases stay clean.
 */
@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;
    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final NotificationRepository notificationRepository;
    private final PasswordEncoder passwordEncoder;
    private final FileStorageService fileStorageService;
    private final JdbcTemplate jdbcTemplate;

    // Injects repositories, password encoder, file storage, and JdbcTemplate required to populate starter data.
    public DataSeeder(
            UserRepository userRepository,
            CompanyRepository companyRepository,
            JobRepository jobRepository,
            ApplicationRepository applicationRepository,
            NotificationRepository notificationRepository,
            PasswordEncoder passwordEncoder,
            FileStorageService fileStorageService,
            JdbcTemplate jdbcTemplate
    ) {
        this.userRepository = userRepository;
        this.companyRepository = companyRepository;
        this.jobRepository = jobRepository;
        this.applicationRepository = applicationRepository;
        this.notificationRepository = notificationRepository;
        this.passwordEncoder = passwordEncoder;
        this.fileStorageService = fileStorageService;
        this.jdbcTemplate = jdbcTemplate;
    }

    // Runs automatically after Spring Boot starts; skips seeding if demo data already exists.
    @Override
    public void run(String... args) {
        // Safely widen any legacy MySQL ENUM column on applications.status to VARCHAR(32) for VIEWED/INTERVIEW stages.
        try (var conn = jdbcTemplate.getDataSource() != null ? jdbcTemplate.getDataSource().getConnection() : null) {
            if (conn != null) {
                String dbProduct = conn.getMetaData().getDatabaseProductName().toLowerCase();
                if (dbProduct.contains("mysql")) {
                    jdbcTemplate.execute("ALTER TABLE applications MODIFY COLUMN status VARCHAR(32) NOT NULL");
                }
            }
        } catch (Exception ignored) {
            // Safe no-op if already VARCHAR(32) or running on PostgreSQL/H2.
        }
        // Always ensure the Admin account exists.
        if (!userRepository.existsByEmail("admin@jobapp.com")) {
            User admin = new User();
            admin.setFullName("Jobmora Admin");
            admin.setEmail("admin@jobapp.com");
            admin.setPassword(passwordEncoder.encode("Admin@123"));
            admin.setRole(Role.ADMIN);
            admin.setHeadline("Platform Administrator");
            admin.setLocation("Bengaluru, India");
            userRepository.save(admin);
        }

        // Only seed demo recruiters, seeker, and sample jobs on an empty job table.
        if (jobRepository.count() > 0) {
            return;
        }

        // 1. Create Recruiter 1 + Company 1 (RazorScale Technologies)
        User recruiter1 = createUserIfMissing(
                "Ananya Sharma",
                "recruiter1@jobapp.com",
                "Recruiter@123",
                Role.RECRUITER,
                "+91 98765 43210",
                "Lead Technical Recruiter at RazorScale",
                "Bengaluru, India",
                "Talent Acquisition, Engineering Hiring",
                null
        );

        Company company1 = new Company();
        company1.setName("RazorScale Technologies");
        company1.setLogoUrl("https://ui-avatars.com/api/?name=RazorScale&background=4F46E5&color=fff&bold=true");
        company1.setWebsite("https://razorscale.example.com");
        company1.setLocation("Bengaluru, India");
        company1.setAbout("RazorScale builds high-throughput payments and fintech infrastructure powering millions of daily transactions across India.");
        company1.setOwner(recruiter1);
        company1 = companyRepository.save(company1);

        // 2. Create Recruiter 2 + Company 2 (CloudPulse AI)
        User recruiter2 = createUserIfMissing(
                "Rohan Mehta",
                "recruiter2@jobapp.com",
                "Recruiter@123",
                Role.RECRUITER,
                "+91 98201 11223",
                "Engineering Hiring Manager at CloudPulse AI",
                "Hyderabad, India",
                "Tech Recruiting, Product Teams",
                null
        );

        Company company2 = new Company();
        company2.setName("CloudPulse AI");
        company2.setLogoUrl("https://ui-avatars.com/api/?name=CloudPulse&background=7C3AED&color=fff&bold=true");
        company2.setWebsite("https://cloudpulse.example.com");
        company2.setLocation("Hyderabad, India");
        company2.setAbout("CloudPulse AI helps fast-growing SaaS teams monitor cloud observability, latency, and AI workloads in real time.");
        company2.setOwner(recruiter2);
        company2 = companyRepository.save(company2);

        // Additional realistic partner companies managed by our two demo recruiters
        Company company3 = new Company();
        company3.setName("SwigSwift Logistics");
        company3.setLogoUrl("https://ui-avatars.com/api/?name=SwigSwift&background=0EA5E9&color=fff&bold=true");
        company3.setWebsite("https://swigswift.example.com");
        company3.setLocation("Pune, India");
        company3.setAbout("SwigSwift powers hyperlocal commerce and same-day supply chain orchestration for 15,000+ merchants.");
        company3.setOwner(recruiter1);
        company3 = companyRepository.save(company3);

        Company company4 = new Company();
        company4.setName("FinNest Digital");
        company4.setLogoUrl("https://ui-avatars.com/api/?name=FinNest&background=10B981&color=fff&bold=true");
        company4.setWebsite("https://finnest.example.com");
        company4.setLocation("Mumbai, India");
        company4.setAbout("FinNest is a modern wealth-tech platform making automated investing and personal finance effortless.");
        company4.setOwner(recruiter2);
        company4 = companyRepository.save(company4);

        // 3. Create Demo Job Seeker with a real downloadable PDF resume document on disk
        String seededResumePath = fileStorageService.ensureDemoPdfExists("aarav_patel_resume.pdf", "Aarav Patel");
        User seeker = createUserIfMissing(
                "Aarav Patel",
                "seeker@jobapp.com",
                "Seeker@123",
                Role.JOB_SEEKER,
                "+91 99887 76655",
                "Full-Stack Java & React Developer | 3 Years Experience",
                "Bengaluru, India",
                "Java, Spring Boot, React, MySQL, Tailwind CSS, Docker, REST API",
                seededResumePath
        );
        if (seeker.getResumeFileName() == null) {
            seeker.setResumeFileName("Aarav_Patel_Resume.pdf");
            seeker = userRepository.save(seeker);
        }

        // 4. Create 8 realistic sample jobs across companies, locations, types, and skill sets
        Job job1 = buildJob(
                "Senior Java Spring Boot Engineer",
                "We are looking for a backend engineer who loves building clean, resilient REST APIs and payment workflows.\n\nWhat you will do:\n- Design and scale Spring Boot 3 microservices handling high traffic.\n- Optimize MySQL queries, indexing, and transactional integrity.\n- Collaborate closely with product, frontend, and DevOps engineers.\n- Mentor junior developers and maintain high code quality standards.\n\nBenefits: Flexible hybrid work, health insurance, learning budget, and ESOPs.",
                company1,
                "Bengaluru, India",
                JobType.FULL_TIME,
                3, 6, 18, 28,
                "Java, Spring Boot, MySQL, Microservices, REST API, Docker",
                recruiter1,
                LocalDateTime.now().minusHours(5)
        );

        Job job2 = buildJob(
                "Frontend Engineer (React + Tailwind)",
                "Join RazorScale's design-obsessed web team to craft fast, accessible dashboards used by thousands of merchants.\n\nKey Responsibilities:\n- Build reusable UI components in React 18, Vite, and Tailwind CSS.\n- Partner with product designers to ship crisp micro-interactions.\n- Integrate REST APIs cleanly with predictable loading and error states.\n- Improve Core Web Vitals and front-end bundle performance.",
                company1,
                "Bengaluru, India",
                JobType.FULL_TIME,
                1, 4, 12, 20,
                "React, JavaScript, Tailwind CSS, HTML, CSS, REST API",
                recruiter1,
                LocalDateTime.now().minusDays(1)
        );

        Job job3 = buildJob(
                "Full-Stack Engineer (Java + React)",
                "CloudPulse AI is hiring a versatile Full-Stack Engineer to own end-to-end features across our SaaS observability console.\n\nWhat we expect:\n- Strong command of Java 17, Spring Boot, and React.\n- Comfortable designing relational schemas in MySQL or PostgreSQL.\n- Passion for clean UX, observability, and writing maintainable code.\n\nWork 100% remotely from anywhere in India with quarterly team offsites.",
                company2,
                "Remote",
                JobType.REMOTE,
                2, 5, 16, 26,
                "Java, Spring Boot, React, MySQL, Docker, TypeScript",
                recruiter2,
                LocalDateTime.now().minusDays(2)
        );

        Job job4 = buildJob(
                "Product Designer (UI/UX)",
                "Shape the visual identity and interaction systems of CloudPulse AI's analytics suite.\n\nWhat you will do:\n- Conduct user interviews and translate insights into clean Figma prototypes.\n- Maintain and evolve our multi-theme design system (light & dark mode).\n- Pair with frontend engineers to polish spacing, typography, and motion.",
                company2,
                "Hyderabad, India",
                JobType.FULL_TIME,
                2, 5, 14, 22,
                "Figma, UI/UX, Design Systems, Prototyping, Tailwind CSS",
                recruiter2,
                LocalDateTime.now().minusDays(3)
        );

        Job job5 = buildJob(
                "DevOps & Cloud Infrastructure Engineer",
                "Own our AWS/Kubernetes infrastructure, CI/CD pipelines, and zero-downtime deployment workflows at SwigSwift.\n\nResponsibilities:\n- Automate infrastructure provisioning using Terraform and GitHub Actions.\n- Manage containerized Spring Boot and Node.js services on Kubernetes.\n- Monitor latency, logs, and alerts with Prometheus and Grafana.",
                company3,
                "Pune, India",
                JobType.FULL_TIME,
                3, 7, 20, 32,
                "Docker, Kubernetes, AWS, Terraform, Linux, CI/CD",
                recruiter1,
                LocalDateTime.now().minusDays(4)
        );

        Job job6 = buildJob(
                "Software Engineering Intern (Backend)",
                "Kickstart your engineering career with a 6-month paid internship at RazorScale with full-time conversion opportunities.\n\nWhat you will learn:\n- Build real production REST APIs with Java and Spring Boot.\n- Write unit tests, participate in code reviews, and work with MySQL.\n- Pair directly with senior mentors on high-impact customer features.",
                company1,
                "Bengaluru, India",
                JobType.INTERNSHIP,
                0, 1, 4, 6,
                "Java, Spring Boot, SQL, Git, Data Structures",
                recruiter1,
                LocalDateTime.now().minusDays(5)
        );

        Job job7 = buildJob(
                "Data Analyst (SQL + Python)",
                "FinNest Digital is looking for an analytical problem solver to turn user funnel and portfolio metrics into actionable product insights.\n\nKey Skills:\n- Write clean SQL queries to answer complex business questions.\n- Build automated dashboards in Power BI or Metabase.\n- Collaborate with growth and product teams on A/B experiments.",
                company4,
                "Mumbai, India",
                JobType.CONTRACT,
                1, 3, 9, 15,
                "SQL, Python, Power BI, Excel, Data Analysis",
                recruiter2,
                LocalDateTime.now().minusDays(6)
        );

        Job job8 = buildJob(
                "Technical Content & Developer Advocate",
                "Help developers adopt CloudPulse AI through hands-on tutorials, sample apps, and crisp technical documentation.\n\nIdeal for an engineer who enjoys writing clear guides, recording quick demos, and speaking with developer communities.",
                company2,
                "Remote",
                JobType.PART_TIME,
                1, 4, 8, 14,
                "React, REST API, Technical Writing, Git, JavaScript",
                recruiter2,
                LocalDateTime.now().minusDays(7)
        );

        List<Job> savedJobs = jobRepository.saveAll(List.of(job1, job2, job3, job4, job5, job6, job7, job8));

        // Seed 1 sample application so both the seeker and recruiter dashboards show realistic activity on first load.
        Application sampleApp = new Application();
        sampleApp.setJob(savedJobs.get(0));
        sampleApp.setApplicant(seeker);
        sampleApp.setCoverLetter("Hi Ananya, I have 3 years of experience building Java, Spring Boot, and React applications and would love to contribute to RazorScale's backend systems.");
        sampleApp.setResumeUrl(seeker.getResumeUrl());
        sampleApp.setResumeFileName(seeker.getResumeFileName());
        sampleApp.setStatus(ApplicationStatus.SHORTLISTED);
        sampleApp.setAppliedAt(LocalDateTime.now().minusHours(3));
        applicationRepository.save(sampleApp);

        // Seed starter notifications so the notification bell shows activity immediately.
        Notification seekerNotif = new Notification();
        seekerNotif.setUser(seeker);
        seekerNotif.setMessage("Your application for Senior Java Spring Boot Engineer at RazorScale Technologies was shortlisted!");
        seekerNotif.setRead(false);
        notificationRepository.save(seekerNotif);

        Notification recruiterNotif = new Notification();
        recruiterNotif.setUser(recruiter1);
        recruiterNotif.setMessage("New application from Aarav Patel for Senior Java Spring Boot Engineer.");
        recruiterNotif.setRead(false);
        notificationRepository.save(recruiterNotif);
    }

    // Creates and saves a demo user only if no account with that email exists yet.
    private User createUserIfMissing(
            String fullName,
            String email,
            String rawPassword,
            Role role,
            String phone,
            String headline,
            String location,
            String skills,
            String resumeUrl
    ) {
        return userRepository.findByEmail(email).orElseGet(() -> {
            User user = new User();
            user.setFullName(fullName);
            user.setEmail(email);
            user.setPassword(passwordEncoder.encode(rawPassword));
            user.setRole(role);
            user.setPhone(phone);
            user.setHeadline(headline);
            user.setLocation(location);
            user.setSkills(skills);
            user.setResumeUrl(resumeUrl);
            return userRepository.save(user);
        });
    }

    // Builds a Job entity instance with all required fields populated.
    private Job buildJob(
            String title,
            String description,
            Company company,
            String location,
            JobType jobType,
            int expMin,
            int expMax,
            int salMin,
            int salMax,
            String skills,
            User postedBy,
            LocalDateTime createdAt
    ) {
        Job job = new Job();
        job.setTitle(title);
        job.setDescription(description);
        job.setCompany(company);
        job.setLocation(location);
        job.setJobType(jobType);
        job.setExperienceMin(expMin);
        job.setExperienceMax(expMax);
        job.setSalaryMin(salMin);
        job.setSalaryMax(salMax);
        job.setSkills(skills);
        job.setActive(true);
        job.setPostedBy(postedBy);
        job.setCreatedAt(createdAt);
        return job;
    }
}
