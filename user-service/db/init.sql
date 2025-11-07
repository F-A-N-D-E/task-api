CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO users (name, email, password) VALUES
  ('Alice', 'alice@example.com', 'password123'),
  ('Bob', 'bob@example.com', 'password123'),
  ('Charlie', 'charlie@example.com', 'password123'),
  ('David', 'david@example.com', 'password123'),
  ('Eve', 'eve@example.com', 'password123'),
  ('Frank', 'frank@example.com', 'password123'),
  ('Grace', 'grace@example.com', 'password123'),
  ('Hank', 'hank@example.com', 'password123'),
  ('Ivy', 'ivy@example.com', 'password123'),
  ('Jack', 'jack@example.com', 'password123');
