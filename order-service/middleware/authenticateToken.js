const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET; // 🔑 our shared secret

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.error("❌ No token provided");
    return res.sendStatus(401); // Unauthorized
  }

  jwt.verify(token, SECRET, (err, user) => {
    if (err) {
      console.error("❌ JWT Verify Error:", err.message);
      return res.sendStatus(403); // Forbidden
    }

    console.log("✅ Token verified for user:", user.username);
    req.user = user;
    next();
  });
}

module.exports = authenticateToken;