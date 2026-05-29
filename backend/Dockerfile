FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache openssl

FROM base AS deps
COPY package*.json ./
RUN npm install --omit=dev

FROM deps AS build
COPY prisma ./prisma
RUN npx prisma generate

FROM base AS runner
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/prisma       ./prisma
COPY src ./src
RUN mkdir -p logs
EXPOSE 4000
CMD ["sh","-c","npx prisma migrate deploy && node src/index.js"]
