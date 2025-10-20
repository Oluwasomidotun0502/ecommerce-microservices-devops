# E-Commerce Microservices Project

This project implements an **e-commerce system** with microservices architecture using:
- **Node.js** (backend services)
- **Docker & Docker Compose**
- **Google Cloud Run & Cloud SQL**
- **Prometheus & Grafana** (monitoring)
- **React frontend**

All environment variables are handled locally via `.env` files, which are ignored by Git using `.gitignore`.

> Note: Docker images use `node:18-alpine` for smaller, faster, and secure builds.


## Project Overview

 **auth-service** – Handles user registration, login, and JWT authentication   
 **product-service** – CRUD operations for products  
 **order-service** – Handles order creation and listing  
 **frontend** – React application interacting with microservices  
 **monitoring** – Prometheus & Grafana dashboards for metrics  
 **images/** – Step-by-step screenshots of setup, testing, and monitoring  


## Folder Structure

ecommerce-microservices-devops/
|- auth-service/
|- product-service/
|- order-service/
|- frontend/
|- monitoring/
|- images/
|- docker-compose.yml
|- README.md
|- .gitignore



## Step 1: Git Setup & `.gitignore`

```
cd /mnt/c/Somidotun-workspace/ecommerce-microservices-devops
git init
touch .gitignore
```

## Add ignore rules:

```
**/node_modules/
*.env
**/secrets/
**/credentials.json
*.log
.vscode/
.idea/
.DS_Store
Thumbs.db
```

```
git add .gitignore
git commit -m "Add .gitignore to protect sensitive files"
```

## Step 1b: Create Project Folders and Main Files

### Create service directories

```
mkdir auth-service product-service order-service frontend monitoring images
```

### Create main files for each service

```
touch auth-service/index.js
touch product-service/index.js
touch order-service/index.js
```

### Create docker-compose

```
touch docker-compose.yml
```

**Frontend folder will contain your React app (src/, package.json, etc.)**
**Monitoring folder contains Prometheus & Grafana setup**


## Step 2: Install Dependencies

**Install Node.js dependencies for each service**:
```
cd auth-service
npm install

cd ../product-service
npm install

cd ../order-service
npm install

cd ../frontend
npm install
```
![01-docker-version.png](images/01-docker-version.png)
![02-docker-hello-world.png](images/02-docker-hello-world.png)
![03-auth-service-install.png](images/03-auth-service-install.png)
![04-auth-server-running.png](images/04-auth-server-running.png)


## Step 3: Docker Build & Run Locally

### Dockerfiles use Node 18 Alpine for smaller, faster, and secure images:
```
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 5000
CMD ["node", "index.js"]
```

**Build and run**:
```
docker-compose build
docker-compose up
```
Auth: http://localhost:5000
Product: http://localhost:5001
Order: http://localhost:5002
![13-docker-build-auth](images/13-docker-build-auth.png)
![14-docker-build-product.png](images/14-docker-build-product.png)
![15-docker-build-order.png](images/15-docker-build-order.png)
![16-docker-compose-up](images/16-docker-compose-up.png)
![docker-compose-up-success.png](images/docker-compose-up-success.png)
![22-docker-logs.png](images/22-docker-logs.png)


## Step 4: Postman Testing

**Steps**:
Import Postman collection (ecommerce.postman_collection.json)
Import Postman environment (ecommerce.postman_environment.json)
Register user → JWT token is generated
Login → sets {{auth-login}} variable
Use {{auth-login}} in Authorization header for all protected requests:
```
Authorization: Bearer {{auth-login}}
```
![05-auth-service-register](images/05-auth-service-register.png)
![06-auth-service-login](images/06-auth-service-login.png)
![07-get-products-empty](images/07-get-products-empty.png)
![08-post-product.png](images/08-post-product.png)
![09-get-product.png](images/09-get-products-filled.png)
![10-put-product.png](images/10-put-product.png)
![11-delete-product.png](images/11-delete-product.png)
![12-get-products-empty-again.png](images/12-get-products-empty-again.png)


## Step 5: Frontend Integration

**Update API URLs in frontend/src/config.js**:
```
export const AUTH_URL = "http://localhost:5000";
export const PRODUCT_URL = "http://localhost:5001";
export const ORDER_URL = "http://localhost:5002";
```
**Start frontend**:
```
cd frontend
npm install -g newman
npm start
```
![38-newman-install.png](images/38-newman-install.png)
![39-newman-success-all-microservices](images/39-newman-success-all-microservices.png)
![48-api-testing.png](images/48-api-testing.png)
![49-frontend-config-urls.png](images/49-frontend-config-urls.png)
![50-frontend-axios-install.png](images/50-frontend-axios-install.png)
![51-frontend-products-load.png](images/51-frontend-products-load.png)
## Step 6: Deploy to Google Cloud Run

### GCP Setup

Create a GCP Project → note PROJECT_ID

Enable required APIs:
```
gcloud services enable run.googleapis.com
gcloud services enable cloudsql.googleapis.com
gcloud services enable containerregistry.googleapis.com
```
**Create Cloud SQL instance → create DB & tables for auth, products, orders**
**(Optional) Use Cloud SQL Proxy for local testing**:
```
./cloud_sql_proxy -instances=PROJECT_ID:REGION:INSTANCE_NAME=tcp:5432
```

**Build & Push Docker Images**
```
docker build -t gcr.io/YOUR_PROJECT_ID/auth-service ./auth-service
docker push gcr.io/YOUR_PROJECT_ID/auth-service

docker build -t gcr.io/YOUR_PROJECT_ID/product-service ./product-service
docker push gcr.io/YOUR_PROJECT_ID/product-service

docker build -t gcr.io/YOUR_PROJECT_ID/order-service ./order-service
docker push gcr.io/YOUR_PROJECT_ID/order-service
```

**Deploy Services**
```
gcloud run deploy auth-service --image gcr.io/YOUR_PROJECT_ID/auth-service --platform managed --region us-central1
gcloud run deploy product-service --image gcr.io/YOUR_PROJECT_ID/product-service --platform managed --region us-central1
gcloud run deploy order-service --image gcr.io/YOUR_PROJECT_ID/order-service --platform managed --region us-central1
```
**Update Postman environment URLs to Cloud Run endpoints.**
![40-gcloud-init.png](images/40-gcloud-init.png)
![41-gcloud-services-enabled.png](images/41-gcloud-services-enabled.png)
![42-docker-build-push.png](images/42-docker-build-push.png)
![43-cloud-run-deploy.png](images/43-cloud-run-deploy.png)
![44-cloud-run-services-list.png](images/44-cloud-run-services-list.png)
![45-cloud-sql-setup.png](images/45-cloud-sql-setup.png)
![46-instance-setuo.png](images/46-instance-setup.png)
![47-database-tables.png](images/47-database-tables.png)
![52-cloudsql-products-update.png](images/52-cloudsql-products-update.png)


## Step 7: Monitoring with Prometheus & Grafana

```
docker-compose -f monitoring/docker-compose.yml up -d
```
Add service /metrics endpoints to Prometheus
Access Grafana dashboards to visualize service metrics
![55-auth-service-prometheus-log.png](images/55-auth-service-prometheus-log.png)
![56-product-service-promitheus-log.png](images/56-product-service-prometheus-log.png)
![57-order-service-prometheus-log.png](images/57-order-service-prometheus-log.png)
![58-grafana-target-health.png](images/58-grafana-target-health.png)
![60-grafana-dashboard-config.png](images/60-grafana-dashboard-config.png)
![61-grafana-prometheus-metrics.png](images/61-grafana-prometheus-metrics.png)
![62-dashboard.png](images/62-dashboard.png)
![63-dashboard.png](images/63-dashboard.png)
![64-dashboard.png](images/64-dashboard.png)


# Learning Outcomes

- Structuring microservices for a complete e-commerce system

- Dockerizing Node.js apps and using Docker Compose

- JWT authentication across multiple services

- React frontend integration with APIs

- Prometheus & Grafana monitoring setup

- Deploying multi-service apps to Google Cloud Run


# Errors, Bugs, & Troubleshooting

- Docker container not starting: Check ports and dependencies in docker-compose.yml

- JWT not working in Postman: Ensure {{auth-login}} variable is updated

- Cloud Run deployment fails: Verify service region, Docker image names, and permissions

- Frontend API unreachable: Update URLs to Cloud Run endpoints

- Database connection issues: Verify Cloud SQL instance and credentials