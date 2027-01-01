# ==============================================================================
# Jobmora Backend — Production Multi-Stage Dockerfile (Render / Railway / Docker)
# ==============================================================================

FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /app

# Cache Maven dependencies first for faster rebuilds
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copy source and build production JAR
COPY src ./src
RUN mvn clean package -DskipTests -B

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Ensure upload directories exist inside the container
RUN mkdir -p /app/uploads/resumes /app/uploads/videos

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8080

# Render injects PORT dynamically; falls back to 8080 locally
ENTRYPOINT ["sh", "-c", "java -Xmx512m -Dserver.port=${PORT:-8080} -jar app.jar"]
