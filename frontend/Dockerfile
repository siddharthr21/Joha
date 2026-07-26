# Use active Node.js environment
FROM node:18-alpine

# Set container work directory
WORKDIR /app

# Copy dependency mappings
COPY package.json .

# Install packages
RUN npm install

# Copy source configurations
COPY . .

# Expose Vite local development port
EXPOSE 5173

# Boot development environment mapping to host bindings
CMD ["npm", "run", "dev", "--", "--host"]
