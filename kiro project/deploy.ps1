# DREAM SACCOS Website Deployment Script for Windows
# PowerShell script to set up the website on Windows Server or local machine

param(
    [string]$Domain = "localhost",
    [string]$Port = "3000",
    [switch]$InstallIIS,
    [switch]$Help
)

# Colors for output
$Red = "Red"
$Green = "Green"
$Yellow = "Yellow"
$Blue = "Cyan"

function Write-Status {
    param([string]$Message)
    Write-Host "[INFO] $Message" -ForegroundColor $Blue
}

function Write-Success {
    param([string]$Message)
    Write-Host "[SUCCESS] $Message" -ForegroundColor $Green
}

function Write-Warning {
    param([string]$Message)
    Write-Host "[WARNING] $Message" -ForegroundColor $Yellow
}

function Write-Error {
    param([string]$Message)
    Write-Host "[ERROR] $Message" -ForegroundColor $Red
}

function Show-Help {
    Write-Host @"
DREAM SACCOS Website Deployment Script for Windows

Usage: .\deploy.ps1 [OPTIONS]

Options:
    -Domain <domain>    Domain name for the website (default: localhost)
    -Port <port>        Port number for the application (default: 3000)
    -InstallIIS         Install and configure IIS as reverse proxy
    -Help               Show this help message

Examples:
    .\deploy.ps1
    .\deploy.ps1 -Domain "dreamsaccos.et" -Port 3000
    .\deploy.ps1 -InstallIIS -Domain "dreamsaccos.et"

Requirements:
    - Windows 10/11 or Windows Server 2016+
    - Administrator privileges
    - Internet connection
"@
}

function Test-Administrator {
    $currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($currentUser)
    return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

function Install-NodeJS {
    Write-Status "Checking Node.js installation..."
    
    try {
        $nodeVersion = node --version 2>$null
        if ($nodeVersion) {
            Write-Success "Node.js is already installed ($nodeVersion)"
            return
        }
    }
    catch {
        # Node.js not found, proceed with installation
    }
    
    Write-Status "Downloading and installing Node.js..."
    
    $nodeUrl = "https://nodejs.org/dist/v18.19.0/node-v18.19.0-x64.msi"
    $nodeInstaller = "$env:TEMP\nodejs-installer.msi"
    
    try {
        Invoke-WebRequest -Uri $nodeUrl -OutFile $nodeInstaller
        Start-Process msiexec.exe -ArgumentList "/i", $nodeInstaller, "/quiet", "/norestart" -Wait
        Remove-Item $nodeInstaller -Force
        
        # Refresh environment variables
        $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
        
        Write-Success "Node.js installed successfully"
    }
    catch {
        Write-Error "Failed to install Node.js: $($_.Exception.Message)"
        exit 1
    }
}

function Install-PM2 {
    Write-Status "Installing PM2..."
    
    try {
        $pm2Version = pm2 --version 2>$null
        if ($pm2Version) {
            Write-Success "PM2 is already installed"
            return
        }
    }
    catch {
        # PM2 not found, proceed with installation
    }
    
    try {
        npm install -g pm2
        npm install -g pm2-windows-startup
        pm2-startup install
        Write-Success "PM2 installed successfully"
    }
    catch {
        Write-Error "Failed to install PM2: $($_.Exception.Message)"
        exit 1
    }
}

function Deploy-Application {
    Write-Status "Deploying application..."
    
    $appDir = "C:\inetpub\dreamsaccos"
    
    # Create application directory
    if (!(Test-Path $appDir)) {
        New-Item -ItemType Directory -Path $appDir -Force | Out-Null
    }
    
    # Copy files
    Copy-Item -Path ".\*" -Destination $appDir -Recurse -Force -Exclude @(".git", "node_modules", "*.md")
    
    # Change to app directory
    Set-Location $appDir
    
    # Install dependencies
    Write-Status "Installing dependencies..."
    npm install --production
    
    # Initialize database
    Write-Status "Initializing database..."
    npm run init-db
    
    # Create .env file
    $envContent = @"
NODE_ENV=production
PORT=$Port
JWT_SECRET=$((New-Guid).Guid.Replace('-', ''))
"@
    $envContent | Out-File -FilePath ".env" -Encoding UTF8
    
    Write-Success "Application deployed to $appDir"
}

function Configure-PM2 {
    Write-Status "Configuring PM2..."
    
    $appDir = "C:\inetpub\dreamsaccos"
    Set-Location $appDir
    
    # Stop existing process
    try {
        pm2 delete dream-saccos 2>$null
    }
    catch {
        # Process doesn't exist, continue
    }
    
    # Start application
    pm2 start server.js --name dream-saccos
    pm2 save
    
    Write-Success "PM2 configured and application started"
}

function Install-IIS {
    if (!$InstallIIS) {
        Write-Warning "Skipping IIS installation (use -InstallIIS flag to install)"
        return
    }
    
    Write-Status "Installing IIS..."
    
    # Enable IIS features
    $features = @(
        "IIS-WebServerRole",
        "IIS-WebServer",
        "IIS-CommonHttpFeatures",
        "IIS-HttpErrors",
        "IIS-HttpLogging",
        "IIS-RequestFiltering",
        "IIS-StaticContent",
        "IIS-DefaultDocument",
        "IIS-DirectoryBrowsing"
    )
    
    foreach ($feature in $features) {
        Enable-WindowsOptionalFeature -Online -FeatureName $feature -All -NoRestart
    }
    
    # Install URL Rewrite module
    $urlRewriteUrl = "https://download.microsoft.com/download/1/2/8/128E2E22-C1B9-44A4-BE2A-5859ED1D4592/rewrite_amd64_en-US.msi"
    $urlRewriteInstaller = "$env:TEMP\urlrewrite.msi"
    
    try {
        Invoke-WebRequest -Uri $urlRewriteUrl -OutFile $urlRewriteInstaller
        Start-Process msiexec.exe -ArgumentList "/i", $urlRewriteInstaller, "/quiet" -Wait
        Remove-Item $urlRewriteInstaller -Force
    }
    catch {
        Write-Warning "Failed to install URL Rewrite module"
    }
    
    Write-Success "IIS installed successfully"
}

function Configure-IIS {
    if (!$InstallIIS) {
        return
    }
    
    Write-Status "Configuring IIS..."
    
    $siteName = "DreamSaccos"
    $appDir = "C:\inetpub\dreamsaccos"
    
    # Import WebAdministration module
    Import-Module WebAdministration -ErrorAction SilentlyContinue
    
    # Remove default website
    try {
        Remove-Website -Name "Default Web Site" -ErrorAction SilentlyContinue
    }
    catch {
        # Default site doesn't exist
    }
    
    # Create new website
    New-Website -Name $siteName -Port 80 -PhysicalPath $appDir
    
    # Create web.config for reverse proxy
    $webConfig = @"
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="ReverseProxyInboundRule1" stopProcessing="true">
          <match url="(.*)" />
          <action type="Rewrite" url="http://localhost:$Port/{R:1}" />
        </rule>
      </rules>
    </rewrite>
  </system.webServer>
</configuration>
"@
    
    $webConfig | Out-File -FilePath "$appDir\web.config" -Encoding UTF8
    
    Write-Success "IIS configured as reverse proxy"
}

function Setup-Firewall {
    Write-Status "Configuring Windows Firewall..."
    
    # Allow Node.js application
    try {
        New-NetFirewallRule -DisplayName "DREAM SACCOS Node.js" -Direction Inbound -Protocol TCP -LocalPort $Port -Action Allow -ErrorAction SilentlyContinue
        Write-Success "Firewall rule added for port $Port"
    }
    catch {
        Write-Warning "Failed to add firewall rule"
    }
    
    if ($InstallIIS) {
        try {
            New-NetFirewallRule -DisplayName "DREAM SACCOS IIS" -Direction Inbound -Protocol TCP -LocalPort 80 -Action Allow -ErrorAction SilentlyContinue
            New-NetFirewallRule -DisplayName "DREAM SACCOS IIS HTTPS" -Direction Inbound -Protocol TCP -LocalPort 443 -Action Allow -ErrorAction SilentlyContinue
            Write-Success "Firewall rules added for IIS"
        }
        catch {
            Write-Warning "Failed to add IIS firewall rules"
        }
    }
}

function Setup-Backup {
    Write-Status "Setting up backup system..."
    
    $backupDir = "C:\Backups\DreamSaccos"
    $appDir = "C:\inetpub\dreamsaccos"
    
    # Create backup directory
    if (!(Test-Path $backupDir)) {
        New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
    }
    
    # Create backup script
    $backupScript = @"
# DREAM SACCOS Backup Script
`$date = Get-Date -Format "yyyyMMdd_HHmmss"
`$backupDir = "$backupDir"
`$appDir = "$appDir"

# Backup database
Copy-Item "`$appDir\database\dream_saccos.db" "`$backupDir\dream_saccos_`$date.db"

# Backup application files
Compress-Archive -Path "`$appDir\*" -DestinationPath "`$backupDir\app_backup_`$date.zip" -Force

# Keep only last 30 days of backups
Get-ChildItem `$backupDir -Name "*.db" | Where-Object { `$_.CreationTime -lt (Get-Date).AddDays(-30) } | Remove-Item -Force
Get-ChildItem `$backupDir -Name "*.zip" | Where-Object { `$_.CreationTime -lt (Get-Date).AddDays(-30) } | Remove-Item -Force

Write-Host "Backup completed: `$date"
"@
    
    $backupScript | Out-File -FilePath "C:\Scripts\backup-dreamsaccos.ps1" -Encoding UTF8
    
    # Create scheduled task for daily backup
    try {
        $action = New-ScheduledTaskAction -Execute "PowerShell.exe" -Argument "-File C:\Scripts\backup-dreamsaccos.ps1"
        $trigger = New-ScheduledTaskTrigger -Daily -At "2:00AM"
        $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
        
        Register-ScheduledTask -TaskName "DREAM SACCOS Backup" -Action $action -Trigger $trigger -Settings $settings -Force
        
        Write-Success "Backup system configured with daily schedule"
    }
    catch {
        Write-Warning "Failed to create scheduled backup task"
    }
}

function Show-Summary {
    Write-Host ""
    Write-Host "==========================================" -ForegroundColor Green
    Write-Host "🎉 DREAM SACCOS Deployment Complete!" -ForegroundColor Green
    Write-Host "==========================================" -ForegroundColor Green
    Write-Host ""
    
    if ($InstallIIS) {
        Write-Host "📍 Application URL: http://$Domain" -ForegroundColor Cyan
        Write-Host "👨‍💼 Admin Panel: http://$Domain/admin.html" -ForegroundColor Cyan
    } else {
        Write-Host "📍 Application URL: http://$Domain`:$Port" -ForegroundColor Cyan
        Write-Host "👨‍💼 Admin Panel: http://$Domain`:$Port/admin.html" -ForegroundColor Cyan
    }
    
    Write-Host "📁 Application Directory: C:\inetpub\dreamsaccos" -ForegroundColor Cyan
    Write-Host "🗄️  Database: C:\inetpub\dreamsaccos\database\dream_saccos.db" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "🔐 Default Admin Credentials:" -ForegroundColor Yellow
    Write-Host "   Username: admin" -ForegroundColor White
    Write-Host "   Password: Tony74245000" -ForegroundColor White
    Write-Host ""
    Write-Host "👤 Sample Member Account:" -ForegroundColor Yellow
    Write-Host "   Email: abebe@example.com" -ForegroundColor White
    Write-Host "   Password: member123" -ForegroundColor White
    Write-Host ""
    Write-Host "📋 Useful Commands:" -ForegroundColor Yellow
    Write-Host "   Check status: pm2 status" -ForegroundColor White
    Write-Host "   View logs: pm2 logs dream-saccos" -ForegroundColor White
    Write-Host "   Restart app: pm2 restart dream-saccos" -ForegroundColor White
    Write-Host "   Manual backup: C:\Scripts\backup-dreamsaccos.ps1" -ForegroundColor White
    Write-Host ""
    Write-Host "🔧 Next Steps:" -ForegroundColor Yellow
    Write-Host "   1. Update admin credentials" -ForegroundColor White
    Write-Host "   2. Configure email settings in .env" -ForegroundColor White
    Write-Host "   3. Add your images to assets/images/" -ForegroundColor White
    Write-Host "   4. Test all functionality" -ForegroundColor White
    Write-Host "   5. Setup SSL certificate (for production)" -ForegroundColor White
    Write-Host ""
    Write-Host "📞 Support: info@dreamsaccos.et" -ForegroundColor Cyan
    Write-Host "==========================================" -ForegroundColor Green
}

# Main deployment process
function Main {
    if ($Help) {
        Show-Help
        return
    }
    
    Write-Host "==========================================" -ForegroundColor Blue
    Write-Host "🏦 DREAM SACCOS Deployment Script" -ForegroundColor Blue
    Write-Host "==========================================" -ForegroundColor Blue
    Write-Host ""
    
    # Check administrator privileges
    if (!(Test-Administrator)) {
        Write-Error "This script requires administrator privileges. Please run as Administrator."
        exit 1
    }
    
    Write-Status "Starting deployment process..."
    
    # Create necessary directories
    if (!(Test-Path "C:\Scripts")) {
        New-Item -ItemType Directory -Path "C:\Scripts" -Force | Out-Null
    }
    
    # Install required software
    Install-NodeJS
    Install-PM2
    Install-IIS
    
    # Deploy application
    Deploy-Application
    Configure-PM2
    Configure-IIS
    
    # Setup firewall and backup
    Setup-Firewall
    Setup-Backup
    
    # Show summary
    Show-Summary
}

# Run main function
Main