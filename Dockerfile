FROM node:20-alpine
WORKDIR /app

COPY package.json server.js index.html manifest.json ./
COPY libs ./libs
COPY bin-debug ./bin-debug
COPY resource ./resource

ENV PORT=8080
EXPOSE 8080

CMD ["node", "server.js"]
