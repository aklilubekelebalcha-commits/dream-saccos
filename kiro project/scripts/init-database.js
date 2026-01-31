const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

// Create database directory if it doesn't exist
const dbDir = path.join(__dirname, '..', 'database');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'dream_saccos.db');

// Create database connection
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error creating database:', err.message);
    process.exit(1);
  } else {
    console.log('✅ Connected to SQLite database');
  }
});

// Database schema
const createTables = () => {
  // Members table
  db.run(`
    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id TEXT UNIQUE NOT NULL,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL,
      address TEXT,
      occupation TEXT,
      monthly_income REAL,
      initial_deposit REAL DEFAULT 0,
      password_hash TEXT NOT NULL,
      registration_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'active', 'suspended', 'closed')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating members table:', err.message);
    } else {
      console.log('✅ Members table created/verified');
    }
  });

  // Savings table
  db.run(`
    CREATE TABLE IF NOT EXISTS savings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id TEXT NOT NULL,
      account_type TEXT NOT NULL CHECK(account_type IN ('voluntary', 'fixed', 'child')),
      amount REAL NOT NULL,
      transaction_type TEXT NOT NULL CHECK(transaction_type IN ('deposit', 'withdrawal')),
      transaction_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      balance REAL NOT NULL DEFAULT 0,
      interest_rate REAL DEFAULT 0,
      maturity_date DATE,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (member_id) REFERENCES members (member_id)
    )
  `, (err) => {
    if (err) {
      console.error('Error creating savings table:', err.message);
    } else {
      console.log('✅ Savings table created/verified');
    }
  });

  // Loan applications table
  db.run(`
    CREATE TABLE IF NOT EXISTS loan_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      loan_id TEXT UNIQUE NOT NULL,
      member_id TEXT NOT NULL,
      loan_type TEXT NOT NULL CHECK(loan_type IN ('business', 'emergency', 'housing', 'personal')),
      loan_amount REAL NOT NULL,
      purpose TEXT NOT NULL,
      duration_months INTEGER NOT NULL,
      interest_rate REAL DEFAULT 12.0,
      collateral TEXT,
      guarantor1_name TEXT,
      guarantor1_phone TEXT,
      guarantor2_name TEXT,
      guarantor2_phone TEXT,
      application_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      approval_date DATETIME,
      disbursement_date DATETIME,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected', 'disbursed', 'completed')),
      approved_by TEXT,
      rejection_reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (member_id) REFERENCES members (member_id)
    )
  `, (err) => {
    if (err) {
      console.error('Error creating loan_applications table:', err.message);
    } else {
      console.log('✅ Loan applications table created/verified');
    }
  });

  // Loan repayments table
  db.run(`
    CREATE TABLE IF NOT EXISTS loan_repayments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      loan_id TEXT NOT NULL,
      member_id TEXT NOT NULL,
      payment_amount REAL NOT NULL,
      principal_amount REAL NOT NULL,
      interest_amount REAL NOT NULL,
      payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      remaining_balance REAL NOT NULL,
      payment_method TEXT DEFAULT 'cash',
      receipt_number TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (loan_id) REFERENCES loan_applications (loan_id),
      FOREIGN KEY (member_id) REFERENCES members (member_id)
    )
  `, (err) => {
    if (err) {
      console.error('Error creating loan_repayments table:', err.message);
    } else {
      console.log('✅ Loan repayments table created/verified');
    }
  });

  // Contact messages table
  db.run(`
    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      subject TEXT,
      message TEXT NOT NULL,
      submitted_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TEXT DEFAULT 'new' CHECK(status IN ('new', 'read', 'responded')),
      response TEXT,
      responded_date DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating contact_messages table:', err.message);
    } else {
      console.log('✅ Contact messages table created/verified');
    }
  });

  // Admin users table
  db.run(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT DEFAULT 'admin' CHECK(role IN ('admin', 'manager', 'staff')),
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      phone TEXT,
      status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive')),
      last_login DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating admin_users table:', err.message);
    } else {
      console.log('✅ Admin users table created/verified');
    }
  });

  // Dividends table
  db.run(`
    CREATE TABLE IF NOT EXISTS dividends (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id TEXT NOT NULL,
      year INTEGER NOT NULL,
      dividend_rate REAL NOT NULL,
      dividend_amount REAL NOT NULL,
      based_on_savings REAL NOT NULL,
      payment_date DATETIME,
      status TEXT DEFAULT 'calculated' CHECK(status IN ('calculated', 'paid')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (member_id) REFERENCES members (member_id)
    )
  `, (err) => {
    if (err) {
      console.error('Error creating dividends table:', err.message);
    } else {
      console.log('✅ Dividends table created/verified');
    }
  });
};

// Insert sample data
const insertSampleData = () => {
  // Sample admin user (password: Tony74245000)
  const bcrypt = require('bcryptjs');
  const adminPassword = bcrypt.hashSync('Tony74245000', 10);
  
  db.run(`
    INSERT OR IGNORE INTO admin_users (username, email, password_hash, first_name, last_name, role)
    VALUES ('admin', 'admin@dreamsaccos.et', ?, 'System', 'Administrator', 'admin')
  `, [adminPassword], (err) => {
    if (err) {
      console.error('Error inserting admin user:', err.message);
    } else {
      console.log('✅ Default admin user created (username: admin, password: Tony74245000)');
    }
  });

  // Sample member data
  const memberPassword = bcrypt.hashSync('member123', 10);
  
  db.run(`
    INSERT OR IGNORE INTO members (
      member_id, first_name, last_name, email, phone, address, 
      occupation, monthly_income, initial_deposit, password_hash, status
    ) VALUES (
      'DS000001', 'Abebe', 'Kebede', 'abebe@example.com', '+251911234567', 
      'Bole Sub-city, Addis Ababa', 'Teacher', 8000, 1000, ?, 'active'
    )
  `, [memberPassword], (err) => {
    if (err) {
      console.error('Error inserting sample member:', err.message);
    } else {
      console.log('✅ Sample member created (email: abebe@example.com, password: member123)');
    }
  });

  // Sample savings data
  db.run(`
    INSERT OR IGNORE INTO savings (member_id, account_type, amount, transaction_type, balance)
    VALUES ('DS000001', 'voluntary', 1000, 'deposit', 1000)
  `, (err) => {
    if (err) {
      console.error('Error inserting sample savings:', err.message);
    } else {
      console.log('✅ Sample savings record created');
    }
  });
};

// Create indexes for better performance
const createIndexes = () => {
  const indexes = [
    'CREATE INDEX IF NOT EXISTS idx_members_email ON members(email)',
    'CREATE INDEX IF NOT EXISTS idx_members_member_id ON members(member_id)',
    'CREATE INDEX IF NOT EXISTS idx_savings_member_id ON savings(member_id)',
    'CREATE INDEX IF NOT EXISTS idx_loans_member_id ON loan_applications(member_id)',
    'CREATE INDEX IF NOT EXISTS idx_loans_status ON loan_applications(status)',
    'CREATE INDEX IF NOT EXISTS idx_repayments_loan_id ON loan_repayments(loan_id)',
    'CREATE INDEX IF NOT EXISTS idx_contact_status ON contact_messages(status)'
  ];

  indexes.forEach((indexQuery, i) => {
    db.run(indexQuery, (err) => {
      if (err) {
        console.error(`Error creating index ${i + 1}:`, err.message);
      }
    });
  });
  
  console.log('✅ Database indexes created');
};

// Execute database initialization
console.log('🔧 Initializing DREAM SACCOS database...\n');

createTables();

// Wait a bit for tables to be created, then insert sample data
setTimeout(() => {
  insertSampleData();
  createIndexes();
  
  setTimeout(() => {
    console.log('\n🎉 Database initialization completed successfully!');
    console.log('\n📋 Database Summary:');
    console.log('   • Members table - Store member information');
    console.log('   • Savings table - Track savings transactions');
    console.log('   • Loan applications table - Manage loan requests');
    console.log('   • Loan repayments table - Track loan payments');
    console.log('   • Contact messages table - Store contact form submissions');
    console.log('   • Admin users table - Manage admin access');
    console.log('   • Dividends table - Track dividend payments');
    console.log('\n🔐 Default Accounts:');
    console.log('   Admin: admin@dreamsaccos.et / Tony74245000');
    console.log('   Member: abebe@example.com / member123');
    console.log('\n💾 Database location: ./database/dream_saccos.db');
    
    db.close((err) => {
      if (err) {
        console.error('Error closing database:', err.message);
      } else {
        console.log('\n✅ Database connection closed');
      }
      process.exit(0);
    });
  }, 1000);
}, 1000);