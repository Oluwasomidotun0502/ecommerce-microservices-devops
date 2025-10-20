require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const authenticateToken = require("./middleware/authenticateToken");
const mysql = require("mysql2/promise");
const client = require("prom-client");

const app = express();
app.use(cors());
app.use(bodyParser.json());

// ✅ Cloud SQL connection pool (Cloud Run socket)
const db = mysql.createPool({
  socketPath: `/cloudsql/${process.env.INSTANCE_CONNECTION_NAME}`,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// ✅ Prometheus metrics setup
const register = new client.Registry();
client.collectDefaultMetrics({ register });

// Service-specific metrics to avoid collisions
const httpRequestCounter = new client.Counter({
  name: "product_service_http_requests_total",
  help: "Total number of HTTP requests to the Product Service",
  labelNames: ["method", "endpoint", "status_code"],
});
register.registerMetric(httpRequestCounter);

const httpRequestDuration = new client.Histogram({
  name: "product_service_http_request_duration_seconds",
  help: "Duration of Product Service HTTP requests in seconds",
  labelNames: ["method", "endpoint", "status_code"],
  buckets: [0.1, 0.3, 0.5, 1, 2, 5],
});
register.registerMetric(httpRequestDuration);

// ✅ Metrics middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = (Date.now() - start) / 1000;
    httpRequestCounter.labels(req.method, req.path, res.statusCode).inc();
    httpRequestDuration.labels(req.method, req.path, res.statusCode).observe(duration);
  });
  next();
});

// ✅ Health check
app.get("/", (req, res) => {
  res.send("Product Service is running with Prometheus metrics");
});

// ✅ Prometheus metrics endpoint
app.get("/metrics", async (req, res) => {
  try {
    res.set("Content-Type", client.register.contentType);
    res.end(await client.register.metrics());
  } catch (err) {
    console.error("❌ Metrics error:", err.message);
    res.status(500).json({ error: "Failed to get metrics" });
  }
});

// ✅ Get all products
app.get("/products", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM products");
    res.json(rows);
  } catch (err) {
    console.error("❌ Database error:", err.message);
    res.status(500).json({ error: "Database error" });
  }
});

// ✅ Get product by ID
app.get("/products/:id", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM products WHERE id = ?", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "Product not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error("❌ Database error:", err.message);
    res.status(500).json({ error: "Database error" });
  }
});

// ✅ Add new product (protected)
app.post("/products", authenticateToken, async (req, res) => {
  const { name, price } = req.body;
  if (!name || !price) {
    return res.status(400).json({ error: "Name and price are required" });
  }

  try {
    const [result] = await db.query(
      "INSERT INTO products (name, price) VALUES (?, ?)",
      [name, price]
    );
    res.status(201).json({ id: result.insertId, name, price });
  } catch (err) {
    console.error("❌ Insert error:", err.message);
    res.status(500).json({ error: "Database error" });
  }
});

// ✅ Update product (protected)
app.put("/products/:id", authenticateToken, async (req, res) => {
  const { name, price } = req.body;
  try {
    const [result] = await db.query(
      "UPDATE products SET name = ?, price = ? WHERE id = ?",
      [name, price, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: "Product not found" });
    res.json({ message: "✅ Product updated" });
  } catch (err) {
    console.error("❌ Update error:", err.message);
    res.status(500).json({ error: "Database error" });
  }
});

// ✅ Delete product (protected)
app.delete("/products/:id", authenticateToken, async (req, res) => {
  try {
    const [result] = await db.query("DELETE FROM products WHERE id = ?", [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: "Product not found" });
    res.json({ message: "🗑️ Product deleted successfully" });
  } catch (err) {
    console.error("❌ Delete error:", err.message);
    res.status(500).json({ error: "Database error" });
  }
});

// ✅ Start the server
const PORT = process.env.PORT || 8080;
app.listen(PORT, () =>
  console.log(`Product Service running on port ${PORT} with Prometheus metrics`)
);

