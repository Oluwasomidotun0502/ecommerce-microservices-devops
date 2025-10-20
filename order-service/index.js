require('dotenv').config();
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const axios = require("axios");
const mysql = require("mysql2/promise"); // promise-based
const authenticateToken = require("./middleware/authenticateToken");
const client = require("prom-client"); // Prometheus client

const app = express();

// ✅ Middleware
app.use(cors());
app.use(bodyParser.json());

// 🔧 Debug environment
console.log("🔧 Environment Config:", {
  PRODUCT_SERVICE_URL: process.env.PRODUCT_SERVICE_URL,
  DB_HOST: process.env.DB_HOST,
  DB_USER: process.env.DB_USER,
  DB_NAME: process.env.DB_NAME,
});

// 🔹 Cloud SQL connection pool (Unix socket for Cloud Run)
const db = mysql.createPool({
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  socketPath: process.env.DB_HOST,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// ✅ Prometheus setup
const collectDefaultMetrics = client.collectDefaultMetrics;
collectDefaultMetrics({ prefix: "order_service_" });

// HTTP request duration histogram
const httpRequestDurationMicroseconds = new client.Histogram({
  name: "order_service_http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "endpoint", "status_code"],
  buckets: [0.1, 0.3, 0.5, 1, 2, 5, 10],
});

// Middleware to measure request duration
app.use((req, res, next) => {
  const end = httpRequestDurationMicroseconds.startTimer();
  res.on("finish", () => {
    end({ method: req.method, endpoint: req.path, status_code: res.statusCode });
  });
  next();
});

// Total revenue counter
const orderValueCounter = new client.Counter({
  name: "order_service_orders_total_value",
  help: "Total value of all orders",
});

// 🔹 Product Service URL
const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL;

// ✅ Health check
app.get("/", (req, res) => res.send("Order Service is running"));

// ✅ Prometheus metrics endpoint
app.get("/metrics", async (req, res) => {
  try {
    res.set("Content-Type", client.register.contentType);
    res.end(await client.register.metrics());
  } catch (err) {
    res.status(500).end(err);
  }
});

// ✅ Create order
app.post("/orders", authenticateToken, async (req, res) => {
  try {
    const { productId, quantity } = req.body;
    if (!productId || !quantity) return res.status(400).json({ error: "productId and quantity required" });

    // Fetch product info from Product Service
    const response = await axios.get(`${PRODUCT_SERVICE_URL}/products`);
    const product = response.data.find(p => p.id === productId);
    if (!product) return res.status(404).json({ error: "Product not found" });

    const total = product.price * quantity;
    const [result] = await db.query(
      "INSERT INTO orders (product_id, quantity, total) VALUES (?, ?, ?)",
      [productId, quantity, total]
    );

    // Increment Prometheus revenue counter
    orderValueCounter.inc(total);

    res.status(201).json({ id: result.insertId, productId, quantity, total });

  } catch (err) {
    console.error("❌ Error creating order:", err.message);
    res.status(500).json({ error: "Database error or Product Service unavailable" });
  }
});

// ✅ Get all orders
app.get("/orders", authenticateToken, async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM orders");
    res.json(rows);
  } catch (err) {
    console.error("❌ Database error:", err.message);
    res.status(500).json({ error: "Database error" });
  }
});

// ✅ Get single order by ID
app.get("/orders/:id", authenticateToken, async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM orders WHERE id = ?", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "Order not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error("❌ Database error:", err.message);
    res.status(500).json({ error: "Database error" });
  }
});

// 🔹 Cloud Run port
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`Order Service running on port ${PORT} with Prometheus metrics`));

module.exports = db;

