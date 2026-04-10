const { Pool } = require('@neondatabase/serverless');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

pool.on('error', (err, client) => {
  console.error('Koneksi Database bermasalah', err);
});

async function initDB() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL
            );
        `);
        
        await pool.query(`
            CREATE TABLE IF NOT EXISTS transactions (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                amount DECIMAL(15, 2) NOT NULL,
                type VARCHAR(20) NOT NULL,
                category VARCHAR(100) NOT NULL,
                description TEXT,
                date VARCHAR(50) NOT NULL
            );
        `);
        console.log('Postgres Database Tables Connected & Verified!');
    } catch (err) {
        console.error('Error initialize tables:', err);
    }
}

initDB();

module.exports = pool;
