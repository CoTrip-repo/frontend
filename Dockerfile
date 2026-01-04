# =========================
# 1) Build stage
# =========================
FROM node:20-alpine AS build
WORKDIR /app

# 빌드 시점 변수
ARG VITE_API_URL
ENV VITE_API_URL=${VITE_API_URL}

# 캐시 최적화: 의존성 정의 먼저 복사
COPY package*.json ./
RUN npm ci

# 소스 복사 후 빌드
COPY . .
RUN npm run build


# =========================
# 2) Runtime stage
# =========================
FROM node:20-alpine
WORKDIR /app

# 정적 파일 서버(nginx/caddy 없이)
RUN npm i -g serve

# 빌드 산출물만 복사
COPY --from=build /app/dist ./dist

# (선택) SPA 라우팅 지원: serve -s 옵션이 history fallback 처리해줌
EXPOSE 80

# 80 포트로 서빙
CMD ["serve", "-s", "dist", "-l", "80"]