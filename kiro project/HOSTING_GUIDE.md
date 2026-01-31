# DREAM SACCOS Website - Complete Hosting Guide

## Table of Contents
1. [Local Development Setup](#local-development-setup)
2. [Shared Hosting (cPanel)](#shared-hosting-cpanel)
3. [VPS/Cloud Server Hosting](#vpscloud-server-hosting)
4. [Free Hosting Options](#free-hosting-options)
5. [Domain and SSL Setup](#domain-and-ssl-setup)
6. [Production Optimization](#production-optimization)
7. [Maintenance and Backups](#maintenance-and-backups)

---

## Local Development Setup

### Prerequisites
- Windows 10/11 or macOS/Linux
- Internet connection
- Administrator privileges

### Option 1: Node.js Server (Full Features)

#### Step 1: Install Node.js
1. **Download Node.js:**
   - Visit [https://nodejs.org/](https://nodejs.org/)
   - Download the LTS version (recommended)
   - Run the installer and follow the setup wizard

2. **Verify Installation:**
   ```bash
   node --version
   npm --version
   ```

#### Step 2: Setup Project
1. **Navigate to project folder:**
   ```bash
   cd path/to/dream-saccos-website
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Initialize database:**
   ```bash
   npm run init-db
   ```

4. **Start the server:**
   ```bash
   npm start
   ```

5. **Access the website:**
   - Website: http://localhost:3000
   - Admin Panel: http://localhost:3000/admin.html

### Option 2: Python Server (Basic Features)

#### If you have Python installed:
1. **Double-click `start_server.bat`** (Windows)
2. **Or run manually:**
   ```bash
   python simple_server.py
   ```
3. **Access:** http://localhost:8000

### Option 3: Direct File Access
- Simply double-click `index.html`
- Limited functionality (no database features)

---

## Shared Hosting (cPanel)

### Best for: Small businesses, budget-friendly hosting

### Requirements
- Shared hosting account with cPanel
- PHP support (for contact forms)
- MySQL database (optional)
- Domain name

### Step 1: Choose a Hosting Provider
**Recommended Ethiopian Hosting Providers:**
- Ethio Telecom Cloud
- EthioNet
- Zemen Technologies
- AddisHost

**International Options:**
- Hostinger ($2-5/month)
- Bluehost ($3-8/month)
- SiteGround ($4-12/month)

### Step 2: Upload Files via cPanel

1. **Login to cPanel**
2. **Open File Manager**
3. **Navigate to public_html folder**
4. **Upload all website files:**
   - index.html
   - admin.html
   - css/ folder
   - js/ folder
   - assets/ folder

### Step 3: Setup Contact Form (PHP)

Create `contact.php` in public_html:

```php
<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    
    $name = htmlspecialchars($input['name'] ?? '');
    $email = filter_var($input['email'] ?? '', FILTER_VALIDATE_EMAIL);
    $phone = htmlspecialchars($input['phone'] ?? '');
    $subject = htmlspecialchars($input['subject'] ?? '');
    $message = htmlspecialchars($input['message'] ?? '');
    
    if (empty($name) || !$email || empty($message)) {
        http_response_code(400);
        echo json_encode(['error' => 'Name, valid email, and message are required']);
        exit;
    }
    
    // Email configuration
    $to = 'info@dreamsaccos.et'; // Change to your email
    $email_subject = "Contact Form: " . $subject;
    $email_body = "Name: $name\nEmail: $email\nPhone: $phone\n\nMessage:\n$message";
    $headers = "From: $email\r\nReply-To: $email\r\n";
    
    if (mail($to, $email_subject, $email_body, $headers)) {
        echo json_encode(['message' => 'Thank you! Your message has been sent.']);
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'Failed to send message. Please try again.']);
    }
} else {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
}
?>
```

### Step 4: Update JavaScript API URL

In `js/script.js`, change:
```javascript
const API_BASE_URL = 'http://localhost:3000/api';
```
to:
```javascript
const API_BASE_URL = 'https://yourdomain.com';
```

---

## VPS/Cloud Server Hosting

### Best for: Full control, scalability, professional deployment

### Recommended Providers

**Ethiopian Cloud Providers:**
- Ethio Telecom Cloud Services
- EthioNet Cloud
- Zemen Cloud Solutions

**International Providers:**
- DigitalOcean ($5-20/month)
- Linode ($5-15/month)
- Vultr ($3-10/month)
- AWS EC2 (pay-as-you-go)
- Google Cloud Platform
- Microsoft Azure

### Step 1: Server Setup (Ubuntu 20.04/22.04)

#### Initial Server Configuration
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 (Process Manager)
sudo npm install -g pm2

# Install Nginx (Web Server)
sudo apt install nginx -y

# Install SSL certificate tool
sudo apt install certbot python3-certbot-nginx -y

# Create application directory
sudo mkdir -p /var/www/dreamsaccos
sudo chown $USER:$USER /var/www/dreamsaccos
```

### Step 2: Deploy Application

```bash
# Navigate to application directory
cd /var/www/dreamsaccos

# Upload your files (use SCP, SFTP, or Git)
# Option 1: Using Git (recommended)
git clone https://github.com/yourusername/dream-saccos-website.git .

# Option 2: Upload files manually via SCP
# scp -r /local/path/* user@server:/var/www/dreamsaccos/

# Install dependencies
npm install

# Initialize database
npm run init-db

# Set production environment
echo "NODE_ENV=production" >> .env
echo "PORT=3000" >> .env
```

### Step 3: Configure PM2

```bash
# Start application with PM2
pm2 start server.js --name "dream-saccos"

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup
# Follow the instructions provided by the command above
```

### Step 4: Configure Nginx

Create Nginx configuration:
```bash
sudo nano /etc/nginx/sites-available/dreamsaccos
```

Add this configuration:
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Serve static files directly
    location /css/ {
        alias /var/www/dreamsaccos/css/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location /js/ {
        alias /var/www/dreamsaccos/js/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location /assets/ {
        alias /var/www/dreamsaccos/assets/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

Enable the site:
```bash
sudo ln -s /etc/nginx/sites-available/dreamsaccos /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Step 5: Setup SSL Certificate

```bash
# Get SSL certificate from Let's Encrypt
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Test automatic renewal
sudo certbot renew --dry-run
```

### Step 6: Configure Firewall

```bash
# Setup UFW firewall
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

---

## Free Hosting Options

### 1. Netlify (Static Site)

**Best for:** Frontend-only version

1. **Create account:** [netlify.com](https://netlify.com)
2. **Drag and drop** your website folder
3. **Custom domain:** Add your domain in site settings
4. **SSL:** Automatically provided

**Limitations:** No backend/database functionality

### 2. Vercel (Static + Serverless)

**Best for:** Static site with API functions

1. **Create account:** [vercel.com](https://vercel.com)
2. **Connect GitHub repository**
3. **Deploy automatically**

### 3. GitHub Pages (Static Only)

**Best for:** Simple static hosting

1. **Create GitHub repository**
2. **Upload files**
3. **Enable GitHub Pages** in repository settings
4. **Access:** https://username.github.io/repository-name

### 4. Heroku (Full Stack)

**Best for:** Complete application with database

1. **Create account:** [heroku.com](https://heroku.com)
2. **Install Heroku CLI**
3. **Deploy:**

```bash
# Login to Heroku
heroku login

# Create app
heroku create dream-saccos-app

# Add environment variables
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your-secret-key

# Deploy
git add .
git commit -m "Deploy to Heroku"
git push heroku main
```

---

## Domain and SSL Setup

### Domain Registration

**Ethiopian Domain (.et):**
- Contact Ethiopian Telecommunications Corporation
- Required documents: Business license, ID
- Cost: ~500-1000 ETB/year

**International Domains:**
- Namecheap ($8-15/year)
- GoDaddy ($10-20/year)
- Google Domains ($12/year)

### DNS Configuration

Point your domain to your hosting:

**For Shared Hosting:**
```
A Record: @ → Your hosting IP
CNAME: www → yourdomain.com
```

**For VPS/Cloud:**
```
A Record: @ → Your server IP
A Record: www → Your server IP
```

### SSL Certificate Setup

**Shared Hosting:**
- Most providers offer free SSL
- Enable in cPanel SSL/TLS section

**VPS/Cloud:**
- Use Let's Encrypt (free)
- Commands provided in VPS section above

---

## Production Optimization

### 1. Performance Optimization

**Minify CSS and JavaScript:**
```bash
# Install minification tools
npm install -g clean-css-cli uglify-js

# Minify CSS
cleancss -o css/style.min.css css/style.css

# Minify JavaScript
uglifyjs js/script.js -o js/script.min.js
```

**Update HTML to use minified files:**
```html
<link rel="stylesheet" href="css/style.min.css">
<script src="js/script.min.js"></script>
```

### 2. Image Optimization

**Compress images:**
- Use tools like TinyPNG, ImageOptim
- Convert to WebP format for better compression
- Add responsive images

### 3. Caching Configuration

**Nginx caching:**
```nginx
location ~* \.(css|js|png|jpg|jpeg|gif|ico|svg)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

### 4. Database Optimization

**For SQLite:**
```sql
-- Regular maintenance
VACUUM;
ANALYZE;

-- Add indexes for better performance
CREATE INDEX idx_members_email ON members(email);
CREATE INDEX idx_loans_status ON loan_applications(status);
```

### 5. Security Hardening

**Environment Variables:**
```bash
# .env file
NODE_ENV=production
JWT_SECRET=your-very-secure-secret-key
DB_PATH=/secure/path/to/database.db
```

**Nginx Security Headers:**
```nginx
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "no-referrer-when-downgrade" always;
add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
```

---

## Maintenance and Backups

### 1. Regular Backups

**Database Backup Script:**
```bash
#!/bin/bash
# backup.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/var/backups/dreamsaccos"
DB_PATH="/var/www/dreamsaccos/database/dream_saccos.db"

mkdir -p $BACKUP_DIR

# Backup database
cp $DB_PATH $BACKUP_DIR/dream_saccos_$DATE.db

# Backup application files
tar -czf $BACKUP_DIR/app_backup_$DATE.tar.gz /var/www/dreamsaccos

# Keep only last 30 days of backups
find $BACKUP_DIR -name "*.db" -mtime +30 -delete
find $BACKUP_DIR -name "*.tar.gz" -mtime +30 -delete

echo "Backup completed: $DATE"
```

**Setup Cron Job:**
```bash
# Edit crontab
crontab -e

# Add daily backup at 2 AM
0 2 * * * /path/to/backup.sh
```

### 2. Monitoring

**PM2 Monitoring:**
```bash
# Check application status
pm2 status

# View logs
pm2 logs dream-saccos

# Restart application
pm2 restart dream-saccos
```

**System Monitoring:**
```bash
# Check disk space
df -h

# Check memory usage
free -h

# Check CPU usage
top
```

### 3. Updates

**Regular Update Process:**
```bash
# Backup first
./backup.sh

# Pull latest code
git pull origin main

# Install new dependencies
npm install

# Restart application
pm2 restart dream-saccos

# Check status
pm2 status
```

---

## Troubleshooting

### Common Issues

**1. Port Already in Use:**
```bash
# Find process using port 3000
sudo lsof -i :3000

# Kill process
sudo kill -9 PID
```

**2. Permission Denied:**
```bash
# Fix file permissions
sudo chown -R $USER:$USER /var/www/dreamsaccos
chmod -R 755 /var/www/dreamsaccos
```

**3. Database Locked:**
```bash
# Stop application
pm2 stop dream-saccos

# Check for database locks
sudo lsof /var/www/dreamsaccos/database/dream_saccos.db

# Restart application
pm2 start dream-saccos
```

**4. SSL Certificate Issues:**
```bash
# Renew certificate
sudo certbot renew

# Check certificate status
sudo certbot certificates
```

### Log Files

**Application Logs:**
```bash
# PM2 logs
pm2 logs dream-saccos

# Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# System logs
sudo journalctl -u nginx
```

---

## Cost Estimation

### Hosting Costs (Monthly)

| Option | Cost (USD) | Features |
|--------|------------|----------|
| Shared Hosting | $3-10 | Basic, limited resources |
| VPS (1GB RAM) | $5-15 | Full control, moderate traffic |
| VPS (2GB RAM) | $10-25 | Better performance |
| Cloud (AWS/GCP) | $10-50+ | Scalable, pay-as-you-go |
| Free Options | $0 | Limited features |

### Additional Costs

- **Domain:** $8-20/year
- **SSL Certificate:** Free (Let's Encrypt) or $10-100/year
- **Email Hosting:** $5-15/month
- **CDN:** $5-20/month (optional)
- **Monitoring:** $10-50/month (optional)

---

## Support and Maintenance

### Technical Support Contacts

**For DREAM SACCOS Website:**
- Email: support@dreamsaccos.et
- Phone: +251 11 123 4567
- Address: Bole Sub-city, Addis Ababa, Ethiopia

### Recommended Maintenance Schedule

**Daily:**
- Monitor server status
- Check error logs

**Weekly:**
- Review backup status
- Check security updates

**Monthly:**
- Update dependencies
- Review performance metrics
- Test backup restoration

**Quarterly:**
- Security audit
- Performance optimization
- Feature updates

---

## Conclusion

This guide provides multiple hosting options for the DREAM SACCOS website, from simple shared hosting to professional cloud deployment. Choose the option that best fits your budget, technical expertise, and requirements.

For production deployment, we recommend:
1. **VPS/Cloud hosting** for full functionality
2. **Professional domain** (.et or .com)
3. **SSL certificate** for security
4. **Regular backups** for data protection
5. **Monitoring** for uptime assurance

Remember to test thoroughly in a staging environment before deploying to production, and always maintain regular backups of your data.