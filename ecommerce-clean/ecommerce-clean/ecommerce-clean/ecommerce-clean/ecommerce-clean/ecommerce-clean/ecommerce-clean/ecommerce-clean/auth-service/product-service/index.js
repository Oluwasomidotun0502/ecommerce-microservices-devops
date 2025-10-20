const express = require('express');
const bodyParser = require('body-parser');

const app = express();
app.use(bodyParser.json());

let products = [
    { id: 1, name: 'Panadol', price: 1200 },
    { id: 2, name: 'Panadol Extra', price: 1500 }
];

// Get all products
app.get('/products', (req, res) => {
    res.json(products);
});

// Add new product
app.post('/products', (req, res) => {
    const product = {
        id: products.length + 1,
        name: req.body.name,
        price: req.body.price
    };
    products.push(product);
    res.json(product);
});

// Update product
app.put('/products/:id', (req, res) => {
    const product = products.find(p => p.id == req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    
    product.name = req.body.name;
    product.price = req.body.price;
    res.json(product);
});

// Delete product
app.delete('/products/:id', (req, res) => {
    products = products.filter(p => p.id != req.params.id);
    res.json({ message: 'Product deleted' });
});

app.listen(5000, () => console.log("Product Service running on port 5000"));
