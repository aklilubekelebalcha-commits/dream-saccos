#!/bin/bash

# DREAM SACCOS Website Deployment Script
# This script automates the deployment process for Ubuntu/Debian servers

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
APP_NAME="dream-saccos"
APP_DIR="/var/www/dreamsaccos"
DOMAIN=""
EMAIL=""

# Functions
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

check_root() {
    if [[ $EUID -eq 0 ]]; then
        print_error "This script should not be run as root"
        exit 1
    fi
}

install_nodejs() {
    print_status "Installing Node.js..."
    
    # Check if Node.js is already installed
    if command -v node &> /dev/null; then
        print_success "Node.js is already installed ($(node --version))"
        return
    fi
    
    # Install Node.js 18.x
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
    
    print_success "Node.js installed successfully"
}

install_pm2() {
    print_status "Installing PM2..."
    
    if command -v pm2 &> /dev/null; then
        print_success "PM2 is already installed"
        return
    fi
    
    sudo npm install -g pm2
    print_success "PM2 installed successfully"
}

install_nginx() {
    print_status "Installing Nginx..."
    
    if command -v nginx &> /dev/null; then
        print_success "Nginx is already installed"
        return
    fi
    
    sudo apt update
    sudo apt install -y nginx
    sudo systemctl enable nginx
    sudo systemctl start nginx
    
    print_success "Nginx installed and started"
}

setup_firewall() {
    print_status "Configuring firewall..."
    
    sudo ufw allow OpenSSH
    sudo ufw allow 'Nginx Full'
    sudo ufw --force enable
    
    print_success "Firewall configured"
}

deploy_application() {
    print_status "Deploying application..."
    
    # Create application directory
    sudo mkdir -p $APP_DIR
    sudo chown $USER:$USER $APP_DIR
    
    # Copy files to deployment directory
    cp -r ./* $APP_DIR/
    cd $APP_DIR
    
    # Install dependencies
    npm install --production
    
    # Initialize database
    npm run init-db
    
    # Set production environment
    echo "NODE_ENV=production" > .env
    echo "PORT=3000" >> .env
    echo "JWT_SECRET=$(openssl rand -base64 32)" >> .env
    
    print_success "Application deployed"
}

configure_pm2() {
    print_status "Configuring PM2..."
    
    cd $APP_DIR
    
    # Stop existing process if running
    pm2 delete $APP_NAME 2>/dev/null || true
    
    # Start application
    pm2 start server.js --name $APP_NAME
    pm2 save
    
    # Setup startup script
    pm2 startup | grep -E '^sudo' | bash
    
    print_success "PM2 configured"
}

configure_nginx() {
    print_status "Configuring Nginx..."
    
    if [[ -z "$DOMAIN" ]]; then
        print_warning "No domain specified, using default configuration"
        DOMAIN="localhost"
    fi
    
    # Create Nginx configuration
    sudo tee /etc/nginx/sites-available/$APP_NAME > /dev/null <<EOF
server {
    listen 80;
    server_name $DOMAIN www.$DOMAIN;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;

    # Static files caching
    location ~* \.(css|js|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        root $APP_DIR;
    }
}
EOF

    # Enable site
    sudo ln -sf /etc/nginx/sites-available/$APP_NAME /etc/nginx/sites-enabled/
    sudo rm -f /etc/nginx/sites-enabled/default
    
    # Test configuration
    sudo nginx -t
    sudo systemctl reload nginx
    
    print_success "Nginx configured"
}

setup_ssl() {
    if [[ -z "$DOMAIN" ]] || [[ "$DOMAIN" == "localhost" ]]; then
        print_warning "Skipping SSL setup (no domain specified)"
        return
    fi
    
    if [[ -z "$EMAIL" ]]; then
        print_warning "Skipping SSL setup (no email specified)"
        return
    fi
    
    print_status "Setting up SSL certificate..."
    
    # Install certbot
    sudo apt install -y certbot python3-certbot-nginx
    
    # Get certificate
    sudo certbot --nginx -d $DOMAIN -d www.$DOMAIN --email $EMAIL --agree-tos --non-interactive
    
    # Test renewal
    sudo certbot renew --dry-run
    
    print_success "SSL certificate configured"
}

setup_backup() {
    print_status "Setting up backup system..."
    
    # Create backup directory
    sudo mkdir -p /var/backups/dreamsaccos
    sudo chown $USER:$USER /var/backups/dreamsaccos
    
    # Create backup script
    cat > /tmp/backup.sh <<'EOF'
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/var/backups/dreamsaccos"
APP_DIR="/var/www/dreamsaccos"

# Backup database
cp $APP_DIR/database/dream_saccos.db $BACKUP_DIR/dream_saccos_$DATE.db

# Backup application files
tar -czf $BACKUP_DIR/app_backup_$DATE.tar.gz $APP_DIR

# Keep only last 30 days
find $BACKUP_DIR -name "*.db" -mtime +30 -delete
find $BACKUP_DIR -name "*.tar.gz" -mtime +30 -delete

echo "Backup completed: $DATE"
EOF

    sudo mv /tmp/backup.sh /usr/local/bin/backup-dreamsaccos.sh
    sudo chmod +x /usr/local/bin/backup-dreamsaccos.sh
    
    # Setup cron job for daily backups
    (crontab -l 2>/dev/null; echo "0 2 * * * /usr/local/bin/backup-dreamsaccos.sh") | crontab -
    
    print_success "Backup system configured"
}

print_summary() {
    echo
    echo "=========================================="
    echo "🎉 DREAM SACCOS Deployment Complete!"
    echo "=========================================="
    echo
    echo "📍 Application URL: http://$DOMAIN"
    echo "👨‍💼 Admin Panel: http://$DOMAIN/admin.html"
    echo "📁 Application Directory: $APP_DIR"
    echo "🗄️  Database: $APP_DIR/database/dream_saccos.db"
    echo
    echo "🔐 Default Admin Credentials:"
    echo "   Username: admin"
    echo "   Password: Tony74245000"
    echo
    echo "👤 Sample Member Account:"
    echo "   Email: abebe@example.com"
    echo "   Password: member123"
    echo
    echo "📋 Useful Commands:"
    echo "   Check status: pm2 status"
    echo "   View logs: pm2 logs $APP_NAME"
    echo "   Restart app: pm2 restart $APP_NAME"
    echo "   Manual backup: /usr/local/bin/backup-dreamsaccos.sh"
    echo
    echo "🔧 Next Steps:"
    echo "   1. Update admin credentials"
    echo "   2. Configure email settings in .env"
    echo "   3. Add your images to assets/images/"
    echo "   4. Test all functionality"
    echo "   5. Setup monitoring (optional)"
    echo
    echo "📞 Support: info@dreamsaccos.et"
    echo "=========================================="
}

# Main deployment process
main() {
    echo "=========================================="
    echo "🏦 DREAM SACCOS Deployment Script"
    echo "=========================================="
    echo
    
    # Get user input
    read -p "Enter your domain name (or press Enter for localhost): " DOMAIN
    if [[ -n "$DOMAIN" ]] && [[ "$DOMAIN" != "localhost" ]]; then
        read -p "Enter your email for SSL certificate: " EMAIL
    fi
    
    echo
    print_status "Starting deployment process..."
    
    check_root
    
    # Update system
    print_status "Updating system packages..."
    sudo apt update && sudo apt upgrade -y
    
    # Install required software
    install_nodejs
    install_pm2
    install_nginx
    
    # Setup firewall
    setup_firewall
    
    # Deploy application
    deploy_application
    configure_pm2
    configure_nginx
    
    # Setup SSL if domain provided
    setup_ssl
    
    # Setup backup system
    setup_backup
    
    # Print summary
    print_summary
}

# Run main function
main "$@"