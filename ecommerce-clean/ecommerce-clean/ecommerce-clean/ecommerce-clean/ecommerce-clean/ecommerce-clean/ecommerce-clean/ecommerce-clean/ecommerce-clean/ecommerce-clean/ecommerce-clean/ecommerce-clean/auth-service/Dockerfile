# Use official Node.js image
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# Copy source code
COPY . .

# Expose Auth Service port
EXPOSE 4000

# Start Auth Service
CMD ["node", "index.js"]
