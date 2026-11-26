FROM node:22-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci

# Copy only required directories instead of recursive "COPY . ." (Fixes docker:S6470)
COPY public/ ./public/
COPY src/ ./src/

# Run as non-root user for container security (Fixes docker:S6471)
RUN chown -R node:node /app
USER node

EXPOSE 3000
CMD ["npm", "start"]
