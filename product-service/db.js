const mysql = require("mysql2");

// Cloud SQL pool
const pool = mysql.createPool({
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD, 
  database: process.env.DB_NAME,    // e.g., ecommerce_db
  socketPath: process.env.DB_HOST,  // Cloud SQL Unix socket
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

module.exports = pool.promise();

