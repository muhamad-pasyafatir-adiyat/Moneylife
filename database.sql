-- Database setup untuk Aplikasi MoneyLife - Smart Finance

CREATE DATABASE IF NOT EXISTS moneylife_db;
USE moneylife_db;

-- Tabel untuk menyimpan transaksi (Pemasukan dan Pengeluaran)
CREATE TABLE IF NOT EXISTS transactions (
    id BIGINT PRIMARY KEY,              -- Menggunakan timestamp seperti Date.now() di script.js
    amount DECIMAL(15, 2) NOT NULL,     -- Nominal transaksi
    type ENUM('masuk', 'keluar') NOT NULL, -- Jenis transaksi (Pemasukan atau Pengeluaran)
    category VARCHAR(100) NOT NULL,     -- Kategori (Makanan, Transportasi, Gaji, dll)
    description TEXT,                   -- Keterangan transaksi
    transaction_date DATETIME NOT NULL, -- Waktu terjadinya transaksi
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP -- Waktu data dibuat di database
);

-- Contoh Data Awal (Opsional - Bisa diabaikan jika tidak perlu)
INSERT INTO transactions (id, amount, type, category, description, transaction_date) VALUES 
(1712739600000, 5000000, 'masuk', 'Gaji', 'Gaji Bulanan', '2024-04-10 10:00:00'),
(1712743200000, 20000, 'keluar', 'Makanan', 'Makan Nasi Goreng', '2024-04-10 12:00:00');
