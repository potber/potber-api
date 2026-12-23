# Base image
FROM node:24-alpine

# Create app directory
WORKDIR /usr/src/app

RUN apk add python3 make g++

# A wildcard is used to ensure both package.json AND package-lock.json are copied
COPY package*.json ./

# Install app dependencies (reproducible: `npm ci` requires the lockfile)
RUN npm ci

# Bundle app source
COPY . .

# Creates a "dist" folder with the production build
RUN npm run build

# Local SQLite databases can be mounted below this writable directory.
RUN mkdir -p /data && chown 1000:1000 /data

# Run as non-root
USER 1000

# Start the server using the production build
ENV NODE_OPTIONS="--enable-source-maps"
CMD ["node", "dist/main"]
