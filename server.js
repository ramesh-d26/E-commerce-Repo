const express = require('express');
const crypto = require('crypto');

const app = express();
app.use(express.json({ limit: '20kb' }));
app.use(express.static('public'));

const products = [
  { id: 1, name: 'Aurora Headphones', price: 2499, emoji: '🎧', tag: 'Audio', desc: 'Wireless over-ear with 30-hour battery.' },
  { id: 2, name: 'Nimbus Sneakers', price: 1899, emoji: '👟', tag: 'Fashion', desc: 'Lightweight everyday running shoes.' },
  { id: 3, name: 'Pulse Smartwatch', price: 3299, emoji: '⌚', tag: 'Wearables', desc: 'Heart-rate, sleep and step tracking.' },
  { id: 4, name: 'Glow Desk Lamp', price: 999, emoji: '💡', tag: 'Home', desc: 'Dimmable warm light with USB charging.' },
  { id: 5, name: 'Terra Backpack', price: 1499, emoji: '🎒', tag: 'Travel', desc: 'Water-resistant with a laptop sleeve.' },
  { id: 6, name: 'Brew Smart Mug', price: 1299, emoji: '☕', tag: 'Kitchen', desc: 'Keeps your coffee hot for 90 minutes.' },
];

// Simple in-memory carts keyed by a random cart id the browser keeps.
const carts = new Map();
const orders = [];
const getCart = id => {
  if (!carts.has(id)) carts.set(id, {});
  return carts.get(id);
};

app.get('/api/products', (req, res) => res.json(products));

app.get('/api/cart', (req, res) => {
  const cart = getCart(req.headers['x-cart'] || '');
  res.json(summary(cart));
});

app.post('/api/cart', (req, res) => {
  const id = String(req.headers['x-cart'] || '');
  const pid = Number(req.body.id);
  const qty = Math.max(-10, Math.min(10, Number(req.body.qty) || 1));
  if (!products.some(p => p.id === pid)) return res.status(404).json({ error: 'Product not found.' });
  const cart = getCart(id);
  cart[pid] = Math.max(0, Math.min(20, (cart[pid] || 0) + qty));
  if (!cart[pid]) delete cart[pid];
  res.json(summary(cart));
});

app.post('/api/checkout', (req, res) => {
  const id = String(req.headers['x-cart'] || '');
  const cart = getCart(id);
  const s = summary(cart);
  if (!s.items.length) return res.status(400).json({ error: 'Your cart is empty.' });
  const name = String(req.body.name || '').trim().slice(0, 60);
  const address = String(req.body.address || '').trim().slice(0, 200);
  if (!name || !address) return res.status(400).json({ error: 'Name and address are required.' });
  const order = { id: 'ORD-' + crypto.randomBytes(3).toString('hex').toUpperCase(), total: s.total, name };
  orders.push(order);
  carts.delete(id);
  res.json(order);
});

function summary(cart) {
  const items = products.filter(p => cart[p.id]).map(p => ({ ...p, qty: cart[p.id], line: p.price * cart[p.id] }));
  return { items, total: items.reduce((t, i) => t + i.line, 0), count: items.reduce((t, i) => t + i.qty, 0) };
}

app.listen(process.env.PORT || 3000, () => console.log('Shop running at http://localhost:' + (process.env.PORT || 3000)));
