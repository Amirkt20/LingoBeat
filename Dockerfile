FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json ./
RUN npm install --ignore-scripts --omit=dev --no-fund --no-audit && node -e "require('pg')" && mkdir data && chown node:node data
COPY *.js *.webp *.mp4 *.png *.webmanifest assets.mjs mark.svg index.html styles.css server.mjs provider.mjs storage.mjs LUCIDE-LICENSE.txt WLLAMA-LICENSE.txt ./
ENV HOST=0.0.0.0 PORT=4173
USER node
EXPOSE 4173
CMD ["node","server.mjs"]
