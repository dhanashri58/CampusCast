const bcrypt = require('bcrypt');
const db = require('../config/db');
const { signToken } = require('../middleware/authMiddleware');

async function loginUser(username, password) {
  if (!username || !password) {
    const error = new Error('Username and password are required.');
    error.statusCode = 400;
    throw error;
  }

  const users = await db.query('SELECT * FROM users WHERE username = ?', [username]);





  
  // Always run bcrypt.compare even when the user is not found.
  // This prevents timing-based username enumeration attacks.
  const DUMMY_HASH = '$2b$10$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ012345';
  const storedHash = users.length > 0 ? users[0].password_hash : DUMMY_HASH;

  const isMatch = await bcrypt.compare(password, storedHash);

  if (users.length === 0 || !isMatch) {
    // Return the same error for both "user not found" and "wrong password"
    // so callers cannot distinguish which condition triggered the rejection.
    const error = new Error('Invalid credentials.');
    error.statusCode = 401;
    throw error;
  }

  const user = users[0];

  const userPayload = {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    department: user.department,
    year: user.year
  };

  const token = signToken(userPayload);

  return {
    token,
    user: userPayload
  };
}

module.exports = {
  loginUser
};
