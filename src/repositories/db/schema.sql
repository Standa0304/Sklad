
CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY,
  code TEXT,
  name TEXT,
  quantity INTEGER DEFAULT 0,
  reserved INTEGER DEFAULT 0,
  location TEXT,
  createdAt TEXT,
  updatedAt TEXT
);


CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,      -- ⚠️ plaintext (jen demo!)
  role TEXT NOT NULL,          -- admin | clerk | supplier | customer
  fullName TEXT
);
