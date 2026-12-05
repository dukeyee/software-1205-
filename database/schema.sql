-- Aero 整合平台資料表結構 (PostgreSQL / Neon)

-- 密碼雜湊使用 pgcrypto 的 crypt() / gen_salt('bf')
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'staff',
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(20) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(60) NOT NULL,
    price INTEGER NOT NULL CHECK (price >= 0),
    specs TEXT NOT NULL,
    image_url VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inquiries (
    id SERIAL PRIMARY KEY,
    customer_name VARCHAR(100) NOT NULL,
    company VARCHAR(120) NOT NULL,
    email VARCHAR(120) NOT NULL,
    product_id VARCHAR(20) NOT NULL REFERENCES products(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    estimated_total INTEGER NOT NULL,
    notes TEXT DEFAULT '',
    status VARCHAR(30) NOT NULL DEFAULT '待處理',
    admin_reply TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 舊版資料庫遷移：把明碼密碼轉成 bcrypt 雜湊，然後刪除明碼欄位
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'users' AND column_name = 'password_plain'
    ) THEN
        UPDATE users SET password_hash = crypt(password_plain, gen_salt('bf'))
        WHERE password_hash IS NULL;
        ALTER TABLE users DROP COLUMN password_plain;
    END IF;
END $$;
ALTER TABLE users ALTER COLUMN password_hash SET NOT NULL;
