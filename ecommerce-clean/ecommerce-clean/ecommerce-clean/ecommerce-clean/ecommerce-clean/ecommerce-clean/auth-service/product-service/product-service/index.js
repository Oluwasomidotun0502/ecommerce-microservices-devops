const express = require('express');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');

const app = express();
app.use(bodyParser.json());

const products = []; // in-memory store

// Middleware to verify JWT
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>
    if (!token) return res.sendStatus(401);

    jwt.verify(token, 'dolly007', (err, user) => { // secret key
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
}

// Health check route
app.get('/', (req, res) => {
    res.json({ message: 'Product Service is running' });
});

// Get all products (protected)
app.get('/products', authenticateToken, (req, res) => res.json(products));

// Add a new product (protected)
app.post('/products', authenticateToken, (req, res) => {
    const { name, price } = req.body;
    const product = { id: products.length + 1, name, price };
    products.push(product);
    res.status(201).json(product);
});

// Update a product (protected)
app.put('/products/:id', authenticateToken, (req, res) => {
    const { id } = req.params;
    const { name, price } = req.body;
    const product = products.find(p => p.id == id);
    if (!product) return res.sendStatus(404);
    product.name = name;
    product.price = price;
    res.json(product);
});

// Delete a product (protected)
app.delete('/products/:id', authenticateToken, (req, res) => {
    const { id } = req.params;
    const index = products.findIndex(p => p.id == id);
    if (index === -1) return res.sendStatus(404);
    products.splice(index, 1);
    res.sendStatus(204);
});

app.listen(5000, () => console.log('Product Service running on port 5000'));
