const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const validator = require('validator');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'dream_saccos_secret_key_2024';

// Security middleware
app.use(helmet());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// CORS configuration
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}));

// Body parser middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname)));

// Database connection
const db = new sqlite3.Database('./database/dream_saccos.db', (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
  }
});

// Middleware to validate Ethiopian phone numbers
const validateEthiopianPhone = (phone) => {
  const phoneRegex = /^(\+251|0)[79]\d{8}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
};

// Middleware to validate Ethiopian names
const validateEthiopianName = (name) => {
  return name && name.length >= 2 && name.length <= 50;
};

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Routes

// Home route - serve the main website
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// API Routes

// Member registration
app.post('/api/register', async (req, res) => {
  try {
    const { 
      firstName, 
      lastName, 
      email, 
      phone, 
      address, 
      occupation, 
      monthlyIncome,
      initialDeposit,
      password 
    } = req.body;

    // Validation
    if (!firstName || !lastName || !email || !phone || !password) {
      return res.status(400).json({ error: 'All required fields must be filled' });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    if (!validateEthiopianPhone(phone)) {
      return res.status(400).json({ error: 'Invalid Ethiopian phone number format' });
    }

    if (!validateEthiopianName(firstName) || !validateEthiopianName(lastName)) {
      return res.status(400).json({ error: 'Invalid name format' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    // Check if user already exists
    db.get('SELECT email FROM members WHERE email = ?', [email], async (err, row) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (row) {
        return res.status(400).json({ error: 'Email already registered' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Generate member ID
      const memberIdPrefix = 'DS';
      const timestamp = Date.now().toString().slice(-6);
      const memberId = memberIdPrefix + timestamp;

      // Insert new member
      const insertQuery = `
        INSERT INTO members (
          member_id, first_name, last_name, email, phone, address, 
          occupation, monthly_income, initial_deposit, password_hash, 
          registration_date, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), 'pending')
      `;

      db.run(insertQuery, [
        memberId, firstName, lastName, email, phone, address,
        occupation, monthlyIncome, initialDeposit, hashedPassword
      ], function(err) {
        if (err) {
          console.error('Registration error:', err);
          return res.status(500).json({ error: 'Registration failed' });
        }

        res.status(201).json({
          message: 'Registration successful! Your application is under review.',
          memberId: memberId,
          status: 'pending'
        });
      });
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Member login
app.post('/api/login', (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    db.get('SELECT * FROM members WHERE email = ?', [email], async (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const validPassword = await bcrypt.compare(password, user.password_hash);
      if (!validPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      if (user.status !== 'active') {
        return res.status(403).json({ error: 'Account not yet approved' });
      }

      // Generate JWT token
      const token = jwt.sign(
        { 
          id: user.id, 
          memberId: user.member_id, 
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name
        },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        message: 'Login successful',
        token: token,
        user: {
          memberId: user.member_id,
          firstName: user.first_name,
          lastName: user.last_name,
          email: user.email,
          phone: user.phone
        }
      });
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Loan application
app.post('/api/loan-application', authenticateToken, (req, res) => {
  try {
    const {
      loanType,
      loanAmount,
      purpose,
      duration,
      collateral,
      guarantor1Name,
      guarantor1Phone,
      guarantor2Name,
      guarantor2Phone
    } = req.body;

    // Validation
    if (!loanType || !loanAmount || !purpose || !duration) {
      return res.status(400).json({ error: 'All required fields must be filled' });
    }

    if (loanAmount < 1000 || loanAmount > 1000000) {
      return res.status(400).json({ error: 'Loan amount must be between 1,000 and 1,000,000 ETB' });
    }

    if (duration < 1 || duration > 120) {
      return res.status(400).json({ error: 'Loan duration must be between 1 and 120 months' });
    }

    // Generate loan application ID
    const loanIdPrefix = 'LA';
    const timestamp = Date.now().toString().slice(-6);
    const loanId = loanIdPrefix + timestamp;

    const insertQuery = `
      INSERT INTO loan_applications (
        loan_id, member_id, loan_type, loan_amount, purpose, duration_months,
        collateral, guarantor1_name, guarantor1_phone, guarantor2_name, guarantor2_phone,
        application_date, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), 'pending')
    `;

    db.run(insertQuery, [
      loanId, req.user.memberId, loanType, loanAmount, purpose, duration,
      collateral, guarantor1Name, guarantor1Phone, guarantor2Name, guarantor2Phone
    ], function(err) {
      if (err) {
        console.error('Loan application error:', err);
        return res.status(500).json({ error: 'Loan application failed' });
      }

      res.status(201).json({
        message: 'Loan application submitted successfully!',
        loanId: loanId,
        status: 'pending'
      });
    });

  } catch (error) {
    console.error('Loan application error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get member dashboard data
app.get('/api/dashboard', authenticateToken, (req, res) => {
  try {
    const memberId = req.user.memberId;

    // Get member basic info
    db.get('SELECT * FROM members WHERE member_id = ?', [memberId], (err, member) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      // Get member's savings
      db.get('SELECT SUM(amount) as total_savings FROM savings WHERE member_id = ?', [memberId], (err, savings) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }

        // Get member's loans
        db.all('SELECT * FROM loan_applications WHERE member_id = ? ORDER BY application_date DESC', [memberId], (err, loans) => {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }

          res.json({
            member: {
              memberId: member.member_id,
              firstName: member.first_name,
              lastName: member.last_name,
              email: member.email,
              phone: member.phone,
              registrationDate: member.registration_date,
              status: member.status
            },
            totalSavings: savings.total_savings || 0,
            loans: loans,
            loanCount: loans.length
          });
        });
      });
    });

  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Contact form submission
app.post('/api/contact', (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;

    // Validation
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Name, email, and message are required' });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    const insertQuery = `
      INSERT INTO contact_messages (name, email, phone, subject, message, submitted_date)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `;

    db.run(insertQuery, [name, email, phone, subject, message], function(err) {
      if (err) {
        console.error('Contact form error:', err);
        return res.status(500).json({ error: 'Failed to submit message' });
      }

      res.json({
        message: 'Thank you for your message! We will get back to you soon.',
        messageId: this.lastID
      });
    });

  } catch (error) {
    console.error('Contact form error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get loan calculator rates
app.get('/api/loan-rates', (req, res) => {
  const rates = {
    business: { min: 12, max: 18, description: 'Business development loans' },
    emergency: { min: 15, max: 20, description: 'Quick emergency loans' },
    housing: { min: 10, max: 15, description: 'Housing and car loans' },
    personal: { min: 14, max: 22, description: 'Personal loans' }
  };

  res.json(rates);
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down server...');
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err.message);
    } else {
      console.log('Database connection closed');
    }
    process.exit(0);
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 DREAM SACCOS Server running on http://localhost:${PORT}`);
  console.log(`📊 Database: SQLite (./database/dream_saccos.db)`);
  console.log(`🔒 Environment: ${process.env.NODE_ENV || 'development'}`);
});