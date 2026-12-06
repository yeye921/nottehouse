# notteroom 백엔드 이미지. backend/ 폴더를 기준으로 만듭니다.
#   docker build -f deploy/backend.Dockerfile backend
# 어느 서버(개발·운영)의 값을 쓸지는 이미지에 넣지 않고, 실행할 때 환경 변수로 받습니다. (deploy/k8s/*.yaml)
FROM eclipse-temurin:21.0.13.1_2-jdk-noble AS build
WORKDIR /src
COPY gradlew settings.gradle build.gradle ./
COPY gradle ./gradle
# 윈도우에서 받은 저장소는 줄 끝이 CRLF 일 수 있어 고칩니다.
RUN sed -i 's/\r$//' gradlew && chmod +x gradlew
COPY src ./src
# 테스트는 DB가 있어야 해서 이미지를 만들 때는 돌리지 않습니다. 합치기 전에 PC에서 ./gradlew test 로 돌립니다.
RUN ./gradlew --no-daemon bootJar -x test && cp "$(ls build/libs/*.jar | grep -v plain)" /app.jar

FROM eclipse-temurin:21.0.13.1_2-jre-noble
WORKDIR /app
COPY --from=build /app.jar /app/app.jar
ENV TZ=Asia/Seoul
USER 10001:10001
EXPOSE 8080
# 메모리 한도(deploy/k8s 의 limits)의 75%까지 힙으로 씁니다.
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
