# Production image for the Next.js site. The build itself (next build) runs inside the compose
# network, because prerendering reads the CMS API: see scripts/deploy.sh.
FROM node:24-alpine
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN rm -rf .next cache tsconfig.tsbuildinfo && mkdir -p builds && chown -R node:node /app
USER node
CMD ["sh", "-c", "exec npx next start -H 0.0.0.0 -p 3000"]
