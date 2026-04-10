const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const db = require('./db');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET_KEY = process.env.JWT_SECRET || 'moneylife_secret_key_123';

app.use(cors());
app.use(express.json());

// Melayani file statis dari folder public/
app.use(express.static(path.join(__dirname, 'public')));

// === AUTHENTICATION MIDDLEWARE ===
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: 'Akses ditolak. Token tidak ada.' });

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) return res.status(403).json({ error: 'Token tidak valid atau sudah kadaluarsa.' });
        req.user = user;
        next();
    });
};

// === ENDPOINTS ===

// 1. Register
app.post('/api/register', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username dan Password dibutuhkan.' });

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await db.query(
            'INSERT INTO users (username, password) VALUES ($1, $2) RETURNING id',
            [username, hashedPassword]
        );
        res.status(201).json({ message: 'Akun berhasil dibuat!', userId: result.rows[0].id });
    } catch (e) {
        if (e.code === '23505') { // Postgres unique violation error code
            return res.status(400).json({ error: 'Username sudah digunakan.' });
        }
        res.status(500).json({ error: 'Gagal membuat akun.' });
    }
});

// 2. Login
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    
    try {
        const result = await db.query('SELECT * FROM users WHERE username = $1', [username]);
        if (result.rows.length === 0) return res.status(400).json({ error: 'Username tidak ditemukan.' });

        const user = result.rows[0];
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) return res.status(400).json({ error: 'Password salah.' });

        const token = jwt.sign({ id: user.id, username: user.username }, SECRET_KEY, { expiresIn: '7d' });
        res.json({ message: 'Login berhasil.', token, username: user.username });
    } catch (e) {
        res.status(500).json({ error: 'Terjadi kesalahan database.' });
    }
});

// 3. Get Transactions
app.get('/api/transactions', authenticateToken, async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM transactions WHERE user_id = $1 ORDER BY date DESC', [req.user.id]);
        res.json(result.rows);
    } catch (e) {
        res.status(500).json({ error: 'Gagal mengambil data.' });
    }
});

// 4. Save Transaction
app.post('/api/transactions', authenticateToken, async (req, res) => {
    const { amount, type, category, description, date } = req.body;
    
    try {
        const result = await db.query(
            'INSERT INTO transactions (user_id, amount, type, category, description, date) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
            [req.user.id, amount, type, category, description, date]
        );
        res.status(201).json({ id: result.rows[0].id, amount, type, category, description, date });
    } catch (e) {
        res.status(500).json({ error: 'Gagal menyimpan transaksi.' });
    }
});

// Fallback routing untuk index.html berjalan mulus di Vercel/Express
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server berjalan di Port ${PORT}`);
});

module.exports = app; // DIbutuhkan oleh Vercel Serverless Function
