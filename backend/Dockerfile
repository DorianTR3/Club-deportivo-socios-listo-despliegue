FROM node:18
WORKDIR /usr/src/app
COPY package.json package-lock.json* ./
RUN npm ci --production
COPY . .
CMD ["node", "server.js"]

