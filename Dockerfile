FROM node:22-slim

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY server.ts firebase-applet-config.json ./

EXPOSE 8080

CMD ["node", "server.ts"]
