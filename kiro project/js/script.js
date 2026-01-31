// API Configuration
const API_BASE_URL = 'http://localhost:3000/api';

// Authentication state
let currentUser = null;
let authToken = localStorage.getItem('authToken');

// Check authentication status on page load
document.addEventListener('DOMContentLoaded', function() {
    if (authToken) {
        validateToken();
    }
    
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');
    const navLinks = document.querySelectorAll('.nav-link');

    // Toggle mobile menu
    hamburger.addEventListener('click', function() {
        hamburger.classList.toggle('active');
        navMenu.classList.toggle('active');
    });

    // Close mobile menu when clicking on a link
    navLinks.forEach(link => {
        link.addEventListener('click', function() {
            hamburger.classList.remove('active');
            navMenu.classList.remove('active');
        });
    });

    // Smooth scrolling for navigation links
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);
            
            if (targetSection) {
                const headerHeight = document.querySelector('.header').offsetHeight;
                const targetPosition = targetSection.offsetTop - headerHeight;
                
                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });

    // Header scroll effect
    window.addEventListener('scroll', function() {
        const header = document.querySelector('.header');
        if (window.scrollY > 100) {
            header.style.background = 'rgba(255, 255, 255, 0.95)';
            header.style.backdropFilter = 'blur(10px)';
        } else {
            header.style.background = '#ffffff';
            header.style.backdropFilter = 'none';
        }
    });

    // Animate elements on scroll
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in-up');
            }
        });
    }, observerOptions);

    // Observe elements for animation
    const animateElements = document.querySelectorAll('.service-card, .feature-card, .stat, .about-text');
    animateElements.forEach(el => observer.observe(el));

    // Join Now button functionality
    const joinBtns = document.querySelectorAll('.join-btn, .cta-btn');
    joinBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            showRegistrationModal();
        });
    });
});

// Authentication Functions
async function validateToken() {
    try {
        const response = await fetch(`${API_BASE_URL}/dashboard`, {
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });

        if (response.ok) {
            const data = await response.json();
            currentUser = data.member;
            updateUIForLoggedInUser();
        } else {
            localStorage.removeItem('authToken');
            authToken = null;
        }
    } catch (error) {
        console.error('Token validation error:', error);
        localStorage.removeItem('authToken');
        authToken = null;
    }
}

function updateUIForLoggedInUser() {
    const joinBtns = document.querySelectorAll('.join-btn, .cta-btn');
    joinBtns.forEach(btn => {
        btn.textContent = 'Dashboard';
        btn.onclick = () => showDashboard();
    });
}

// Modal Functions
function showRegistrationModal() {
    const modal = createModal('Member Registration', getRegistrationForm());
    document.body.appendChild(modal);
}

function showLoginModal() {
    const modal = createModal('Member Login', getLoginForm());
    document.body.appendChild(modal);
}

function showDashboard() {
    if (!authToken) {
        showLoginModal();
        return;
    }
    
    const modal = createModal('Member Dashboard', '<div id="dashboard-content">Loading...</div>');
    document.body.appendChild(modal);
    loadDashboardData();
}

function createModal(title, content) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>${title}</h3>
                <button class="modal-close" onclick="closeModal(this)">&times;</button>
            </div>
            <div class="modal-body">
                ${content}
            </div>
        </div>
    `;
    
    // Add modal styles if not already added
    if (!document.getElementById('modal-styles')) {
        const styles = document.createElement('style');
        styles.id = 'modal-styles';
        styles.textContent = `
            .modal-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 10000;
            }
            .modal-content {
                background: white;
                border-radius: 8px;
                max-width: 600px;
                width: 90%;
                max-height: 90vh;
                overflow-y: auto;
                box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
            }
            .modal-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 20px;
                border-bottom: 1px solid #e2e8f0;
                background: var(--primary-blue);
                color: white;
                border-radius: 8px 8px 0 0;
            }
            .modal-close {
                background: none;
                border: none;
                font-size: 24px;
                color: white;
                cursor: pointer;
                padding: 0;
                width: 30px;
                height: 30px;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            .modal-body {
                padding: 20px;
            }
            .form-group {
                margin-bottom: 15px;
            }
            .form-group label {
                display: block;
                margin-bottom: 5px;
                color: var(--primary-blue);
                font-weight: 500;
            }
            .form-group input, .form-group select, .form-group textarea {
                width: 100%;
                padding: 10px;
                border: 2px solid #e2e8f0;
                border-radius: 5px;
                font-size: 14px;
            }
            .form-group input:focus, .form-group select:focus, .form-group textarea:focus {
                outline: none;
                border-color: var(--primary-green);
            }
            .btn-primary {
                background: var(--primary-blue);
                color: white;
                border: none;
                padding: 12px 24px;
                border-radius: 5px;
                cursor: pointer;
                font-size: 16px;
                width: 100%;
                margin-top: 10px;
            }
            .btn-primary:hover {
                background: #1e40af;
            }
            .btn-secondary {
                background: var(--primary-green);
                color: white;
                border: none;
                padding: 8px 16px;
                border-radius: 5px;
                cursor: pointer;
                font-size: 14px;
                margin: 5px;
            }
            .text-center {
                text-align: center;
            }
            .mt-3 {
                margin-top: 15px;
            }
            .dashboard-stats {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 15px;
                margin-bottom: 20px;
            }
            .stat-card {
                background: var(--light-gray);
                padding: 20px;
                border-radius: 8px;
                text-align: center;
            }
            .stat-value {
                font-size: 24px;
                font-weight: bold;
                color: var(--primary-green);
            }
            .stat-label {
                color: var(--dark-gray);
                margin-top: 5px;
            }
        `;
        document.head.appendChild(styles);
    }
    
    return modal;
}

function closeModal(element) {
    const modal = element.closest('.modal-overlay');
    if (modal) {
        modal.remove();
    }
}

function getRegistrationForm() {
    return `
        <form id="registration-form">
            <div class="form-group">
                <label for="firstName">First Name *</label>
                <input type="text" id="firstName" name="firstName" required>
            </div>
            <div class="form-group">
                <label for="lastName">Last Name *</label>
                <input type="text" id="lastName" name="lastName" required>
            </div>
            <div class="form-group">
                <label for="email">Email Address *</label>
                <input type="email" id="email" name="email" required>
            </div>
            <div class="form-group">
                <label for="phone">Phone Number *</label>
                <input type="tel" id="phone" name="phone" placeholder="+251911234567" required>
            </div>
            <div class="form-group">
                <label for="address">Address</label>
                <input type="text" id="address" name="address" placeholder="City, Sub-city">
            </div>
            <div class="form-group">
                <label for="occupation">Occupation</label>
                <input type="text" id="occupation" name="occupation">
            </div>
            <div class="form-group">
                <label for="monthlyIncome">Monthly Income (ETB)</label>
                <input type="number" id="monthlyIncome" name="monthlyIncome" min="0">
            </div>
            <div class="form-group">
                <label for="initialDeposit">Initial Deposit (ETB)</label>
                <input type="number" id="initialDeposit" name="initialDeposit" min="100" placeholder="Minimum 100 ETB">
            </div>
            <div class="form-group">
                <label for="password">Password *</label>
                <input type="password" id="password" name="password" required minlength="6">
            </div>
            <div class="form-group">
                <label for="confirmPassword">Confirm Password *</label>
                <input type="password" id="confirmPassword" name="confirmPassword" required>
            </div>
            <button type="submit" class="btn-primary">Register</button>
            <div class="text-center mt-3">
                <p>Already have an account? <a href="#" onclick="closeModal(this); showLoginModal();">Login here</a></p>
            </div>
        </form>
    `;
}

function getLoginForm() {
    return `
        <form id="login-form">
            <div class="form-group">
                <label for="loginEmail">Email Address</label>
                <input type="email" id="loginEmail" name="email" required>
            </div>
            <div class="form-group">
                <label for="loginPassword">Password</label>
                <input type="password" id="loginPassword" name="password" required>
            </div>
            <button type="submit" class="btn-primary">Login</button>
            <div class="text-center mt-3">
                <p>Don't have an account? <a href="#" onclick="closeModal(this); showRegistrationModal();">Register here</a></p>
            </div>
        </form>
    `;
}

// Form Handlers
document.addEventListener('submit', async function(e) {
    if (e.target.id === 'registration-form') {
        e.preventDefault();
        await handleRegistration(e.target);
    } else if (e.target.id === 'login-form') {
        e.preventDefault();
        await handleLogin(e.target);
    }
});

async function handleRegistration(form) {
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);
    
    // Validate passwords match
    if (data.password !== data.confirmPassword) {
        alert('Passwords do not match');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            alert(`Registration successful! Your Member ID is: ${result.memberId}. Your application is under review.`);
            closeModal(form);
        } else {
            alert(result.error || 'Registration failed');
        }
    } catch (error) {
        console.error('Registration error:', error);
        alert('Registration failed. Please try again.');
    }
}

async function handleLogin(form) {
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);
    
    try {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            authToken = result.token;
            currentUser = result.user;
            localStorage.setItem('authToken', authToken);
            updateUIForLoggedInUser();
            closeModal(form);
            alert(`Welcome back, ${currentUser.firstName}!`);
        } else {
            alert(result.error || 'Login failed');
        }
    } catch (error) {
        console.error('Login error:', error);
        alert('Login failed. Please try again.');
    }
}

async function loadDashboardData() {
    try {
        const response = await fetch(`${API_BASE_URL}/dashboard`, {
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            displayDashboard(data);
        } else {
            document.getElementById('dashboard-content').innerHTML = '<p>Error loading dashboard data</p>';
        }
    } catch (error) {
        console.error('Dashboard error:', error);
        document.getElementById('dashboard-content').innerHTML = '<p>Error loading dashboard data</p>';
    }
}

function displayDashboard(data) {
    const content = `
        <div class="dashboard-stats">
            <div class="stat-card">
                <div class="stat-value">ETB ${data.totalSavings.toLocaleString()}</div>
                <div class="stat-label">Total Savings</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${data.loanCount}</div>
                <div class="stat-label">Loan Applications</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${data.member.status}</div>
                <div class="stat-label">Account Status</div>
            </div>
        </div>
        
        <div class="dashboard-section">
            <h4>Member Information</h4>
            <p><strong>Member ID:</strong> ${data.member.memberId}</p>
            <p><strong>Name:</strong> ${data.member.firstName} ${data.member.lastName}</p>
            <p><strong>Email:</strong> ${data.member.email}</p>
            <p><strong>Phone:</strong> ${data.member.phone}</p>
            <p><strong>Registration Date:</strong> ${new Date(data.member.registrationDate).toLocaleDateString()}</p>
        </div>
        
        <div class="dashboard-actions">
            <button class="btn-secondary" onclick="showLoanApplicationModal()">Apply for Loan</button>
            <button class="btn-secondary" onclick="logout()">Logout</button>
        </div>
        
        ${data.loans.length > 0 ? `
        <div class="dashboard-section">
            <h4>Recent Loan Applications</h4>
            ${data.loans.slice(0, 3).map(loan => `
                <div style="border: 1px solid #e2e8f0; padding: 10px; margin: 5px 0; border-radius: 5px;">
                    <strong>${loan.loan_type.toUpperCase()}</strong> - ETB ${loan.loan_amount.toLocaleString()}<br>
                    <small>Status: ${loan.status} | Applied: ${new Date(loan.application_date).toLocaleDateString()}</small>
                </div>
            `).join('')}
        </div>
        ` : ''}
    `;
    
    document.getElementById('dashboard-content').innerHTML = content;
}

function showLoanApplicationModal() {
    const modal = createModal('Loan Application', getLoanApplicationForm());
    document.body.appendChild(modal);
}

function getLoanApplicationForm() {
    return `
        <form id="loan-application-form">
            <div class="form-group">
                <label for="loanType">Loan Type *</label>
                <select id="loanType" name="loanType" required>
                    <option value="">Select loan type</option>
                    <option value="business">Business Loan</option>
                    <option value="emergency">Emergency Loan</option>
                    <option value="housing">Housing/Car Loan</option>
                    <option value="personal">Personal Loan</option>
                </select>
            </div>
            <div class="form-group">
                <label for="loanAmount">Loan Amount (ETB) *</label>
                <input type="number" id="loanAmount" name="loanAmount" min="1000" max="1000000" required>
            </div>
            <div class="form-group">
                <label for="purpose">Purpose *</label>
                <textarea id="purpose" name="purpose" rows="3" required placeholder="Describe the purpose of the loan"></textarea>
            </div>
            <div class="form-group">
                <label for="duration">Duration (Months) *</label>
                <input type="number" id="duration" name="duration" min="1" max="120" required>
            </div>
            <div class="form-group">
                <label for="collateral">Collateral</label>
                <textarea id="collateral" name="collateral" rows="2" placeholder="Describe any collateral (optional)"></textarea>
            </div>
            <div class="form-group">
                <label for="guarantor1Name">Guarantor 1 Name</label>
                <input type="text" id="guarantor1Name" name="guarantor1Name">
            </div>
            <div class="form-group">
                <label for="guarantor1Phone">Guarantor 1 Phone</label>
                <input type="tel" id="guarantor1Phone" name="guarantor1Phone">
            </div>
            <div class="form-group">
                <label for="guarantor2Name">Guarantor 2 Name</label>
                <input type="text" id="guarantor2Name" name="guarantor2Name">
            </div>
            <div class="form-group">
                <label for="guarantor2Phone">Guarantor 2 Phone</label>
                <input type="tel" id="guarantor2Phone" name="guarantor2Phone">
            </div>
            <button type="submit" class="btn-primary">Submit Application</button>
        </form>
    `;
}

// Handle loan application submission
document.addEventListener('submit', async function(e) {
    if (e.target.id === 'loan-application-form') {
        e.preventDefault();
        await handleLoanApplication(e.target);
    }
});

async function handleLoanApplication(form) {
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);
    
    try {
        const response = await fetch(`${API_BASE_URL}/loan-application`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            alert(`Loan application submitted successfully! Application ID: ${result.loanId}`);
            closeModal(form);
        } else {
            alert(result.error || 'Loan application failed');
        }
    } catch (error) {
        console.error('Loan application error:', error);
        alert('Loan application failed. Please try again.');
    }
}

function logout() {
    localStorage.removeItem('authToken');
    authToken = null;
    currentUser = null;
    
    // Reset UI
    const joinBtns = document.querySelectorAll('.join-btn, .cta-btn');
    joinBtns.forEach(btn => {
        btn.textContent = btn.classList.contains('join-btn') ? 'Join Now' : 'Become a Member';
        btn.onclick = () => showRegistrationModal();
    });
    
    closeModal(document.querySelector('.modal-close'));
    alert('Logged out successfully');
}

/**
 * Loan Calculator Function
 * Calculates monthly payment, total interest, and total amount for a loan
 * Uses the standard loan payment formula: M = P * [r(1+r)^n] / [(1+r)^n - 1]
 */
async function calculateLoan() {
    // Get input values
    const loanAmount = parseFloat(document.getElementById('loanAmount').value);
    const annualInterestRate = parseFloat(document.getElementById('interestRate').value);
    const durationMonths = parseInt(document.getElementById('duration').value);

    // Validate inputs
    if (!loanAmount || !annualInterestRate || !durationMonths) {
        alert('Please fill in all fields with valid numbers.');
        return;
    }

    if (loanAmount <= 0) {
        alert('Loan amount must be greater than 0.');
        return;
    }

    if (annualInterestRate <= 0 || annualInterestRate > 100) {
        alert('Interest rate must be between 0 and 100.');
        return;
    }

    if (durationMonths <= 0 || durationMonths > 120) {
        alert('Duration must be between 1 and 120 months.');
        return;
    }

    // Convert annual interest rate to monthly decimal rate
    const monthlyInterestRate = (annualInterestRate / 100) / 12;

    // Calculate monthly payment using loan payment formula
    let monthlyPayment;
    if (monthlyInterestRate === 0) {
        // If no interest, simple division
        monthlyPayment = loanAmount / durationMonths;
    } else {
        // Standard loan payment formula
        const numerator = monthlyInterestRate * Math.pow(1 + monthlyInterestRate, durationMonths);
        const denominator = Math.pow(1 + monthlyInterestRate, durationMonths) - 1;
        monthlyPayment = loanAmount * (numerator / denominator);
    }

    // Calculate total amount and total interest
    const totalAmount = monthlyPayment * durationMonths;
    const totalInterest = totalAmount - loanAmount;

    // Format numbers with Ethiopian Birr currency
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-ET', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    // Display results
    document.getElementById('monthlyPayment').textContent = `ETB ${formatCurrency(monthlyPayment)}`;
    document.getElementById('totalInterest').textContent = `ETB ${formatCurrency(totalInterest)}`;
    document.getElementById('totalAmount').textContent = `ETB ${formatCurrency(totalAmount)}`;

    // Add animation to results
    const resultItems = document.querySelectorAll('.result-item');
    resultItems.forEach((item, index) => {
        setTimeout(() => {
            item.style.transform = 'scale(1.05)';
            item.style.transition = 'transform 0.3s ease';
            setTimeout(() => {
                item.style.transform = 'scale(1)';
            }, 300);
        }, index * 100);
    });

    // Log calculation for debugging (remove in production)
    console.log('Loan Calculation:', {
        loanAmount: loanAmount,
        annualInterestRate: annualInterestRate,
        durationMonths: durationMonths,
        monthlyInterestRate: monthlyInterestRate,
        monthlyPayment: monthlyPayment,
        totalAmount: totalAmount,
        totalInterest: totalInterest
    });
}

// Load loan rates from API
async function loadLoanRates() {
    try {
        const response = await fetch(`${API_BASE_URL}/loan-rates`);
        if (response.ok) {
            const rates = await response.json();
            console.log('Current loan rates:', rates);
            
            // Update interest rate placeholder with current rates
            const interestRateInput = document.getElementById('interestRate');
            if (interestRateInput) {
                interestRateInput.placeholder = 'Current rates: 12-22%';
            }
        }
    } catch (error) {
        console.error('Error loading loan rates:', error);
    }
}

// Add Enter key support for calculator inputs
document.addEventListener('DOMContentLoaded', function() {
    // Load loan rates when page loads
    loadLoanRates();
    
    const calculatorInputs = document.querySelectorAll('#loanAmount, #interestRate, #duration');
    
    calculatorInputs.forEach(input => {
        input.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                calculateLoan();
            }
        });

        // Add input validation and formatting
        input.addEventListener('input', function() {
            // Remove any non-numeric characters except decimal point
            if (this.id !== 'duration') {
                this.value = this.value.replace(/[^0-9.]/g, '');
                
                // Ensure only one decimal point
                const parts = this.value.split('.');
                if (parts.length > 2) {
                    this.value = parts[0] + '.' + parts.slice(1).join('');
                }
            } else {
                // Duration should be integer only
                this.value = this.value.replace(/[^0-9]/g, '');
            }
        });
    });
});

// Utility function to format Ethiopian phone numbers
function formatEthiopianPhone(phone) {
    // Remove all non-numeric characters
    const cleaned = phone.replace(/\D/g, '');
    
    // Check if it starts with country code
    if (cleaned.startsWith('251')) {
        return `+${cleaned.slice(0, 3)} ${cleaned.slice(3, 5)} ${cleaned.slice(5, 8)} ${cleaned.slice(8)}`;
    } else if (cleaned.startsWith('0')) {
        return `${cleaned.slice(0, 2)} ${cleaned.slice(2, 5)} ${cleaned.slice(5, 9)}`;
    }
    
    return phone;
}

// Add some interactive features for better user experience
document.addEventListener('DOMContentLoaded', function() {
    // Add hover effects to service cards
    const serviceCards = document.querySelectorAll('.service-card');
    serviceCards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-10px) scale(1.02)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0) scale(1)';
        });
    });

    // Add click-to-copy functionality for contact information
    const contactInfo = document.querySelectorAll('.contact-info p');
    contactInfo.forEach(info => {
        info.style.cursor = 'pointer';
        info.title = 'Click to copy';
        
        info.addEventListener('click', function() {
            const text = this.textContent.trim();
            navigator.clipboard.writeText(text).then(() => {
                // Show temporary feedback
                const originalText = this.innerHTML;
                this.innerHTML = '<i class="fas fa-check"></i> Copied!';
                this.style.color = '#10b981';
                
                setTimeout(() => {
                    this.innerHTML = originalText;
                    this.style.color = '';
                }, 2000);
            }).catch(() => {
                // Fallback for older browsers
                const textArea = document.createElement('textarea');
                textArea.value = text;
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
                
                // Show feedback
                const originalText = this.innerHTML;
                this.innerHTML = '<i class="fas fa-check"></i> Copied!';
                this.style.color = '#10b981';
                
                setTimeout(() => {
                    this.innerHTML = originalText;
                    this.style.color = '';
                }, 2000);
            });
        });
    });

    // Add loading state to calculate button
    const calculateBtn = document.querySelector('.calculate-btn');
    if (calculateBtn) {
        calculateBtn.addEventListener('click', function() {
            const originalText = this.textContent;
            this.textContent = 'Calculating...';
            this.disabled = true;
            
            setTimeout(() => {
                this.textContent = originalText;
                this.disabled = false;
            }, 500);
        });
    }
});

// Performance optimization: Debounce scroll events
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Apply debouncing to scroll event
const debouncedScrollHandler = debounce(function() {
    const header = document.querySelector('.header');
    if (window.scrollY > 100) {
        header.style.background = 'rgba(255, 255, 255, 0.95)';
        header.style.backdropFilter = 'blur(10px)';
    } else {
        header.style.background = '#ffffff';
        header.style.backdropFilter = 'none';
    }
}, 10);

window.addEventListener('scroll', debouncedScrollHandler);