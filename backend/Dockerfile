FROM node:22-alpine

# Install build tools required for argon2 native compilation
RUN apk add --no-cache python3 make g++

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

# Copy only the required application source directory instead of recursive "COPY . ."
COPY src/ ./src/

RUN mkdir -p uploads && chown -R node:node /app
USER node

EXPOSE 5000
CMD ["node", "src/app.js"]
