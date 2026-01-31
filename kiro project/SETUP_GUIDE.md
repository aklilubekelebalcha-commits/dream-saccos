# DREAM SACCOS Website Setup Guide

## Option 1: Node.js Server (Recommended)

### Step 1: Install Node.js
1. Go to [https://nodejs.org/](https://nodejs.org/)
2. Download the LTS version for Windows
3. Run the installer and follow the setup wizard
4. Restart your command prompt/PowerShell

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Initialize Database
```bash
npm run init-db
```

### Step 4: Start the Server
```bash
npm start
```

The server will run on http://localhost:3000

## Option 2: Python Server (Alternative)

If you have Python installed, you can use the simple Python server:

### For Python 3:
```bash
python -m http.server 8000
```

### For Python 2:
```bash
python -m SimpleHTTPServer 8000
```

Then open http://dreamsaccos.com in your browser.

**Note:** The Python server only serves static files. For full functionality (database, user registration, loan applications), you need the Node.js server.

## Option 3: Direct File Access

You can also open the `index.html` file directly in your web browser:
1. Navigate to the project folder
2. Double-click on `index.html`
3. The website will open in your default browser

**Note:** Some features like the loan calculator will work, but database features won't be available.

## Features Available by Setup Method

| Feature | Direct File | Python Server | Node.js Server |
|---------|-------------|---------------|----------------|
| Website Display | ✅ | ✅ | ✅ |
| Loan Calculator | ✅ | ✅ | ✅ |
| Member Registration | ❌ | ❌ | ✅ |
| Member Login | ❌ | ❌ | ✅ |
| Loan Applications | ❌ | ❌ | ✅ |
| Admin Panel | ❌ | ❌ | ✅ |
| Database Storage | ❌ | ❌ | ✅ |

## Database Information

When using the Node.js server:
- Database: SQLite (stored in `./database/dream_saccos.db`)
- Default admin: username `admin`, password `Tony74245000`
- Sample member: email `abebe@example.com`, password `member123`

## Troubleshooting

### Node.js Installation Issues
- Make sure to restart your terminal after installing Node.js
- Check if Node.js is in your PATH: `node --version`
- If still not working, try reinstalling Node.js

### Port Already in Use
If port 3000 is busy, you can change it in the `.env` file:
```
PORT=3001
```

### Database Issues
If you encounter database errors:
1. Delete the `database` folder
2. Run `npm run init-db` again

## Next Steps

1. **Install Node.js** for full functionality
2. **Customize the content** in `index.html`
3. **Add your images** to `assets/images/` folder
4. **Update contact information** in the footer
5. **Configure email settings** in `.env` for notifications
6. **Set up SSL certificate** for production deployment

## Production Deployment

For production deployment:
1. Set `NODE_ENV=production` in `.env`
2. Use a process manager like PM2
3. Set up a reverse proxy with Nginx
4. Configure SSL certificates
5. Set up regular database backups

## Support

For technical support with this DREAM SACCOS website:
- Check the README.md file
- Review the code comments
- Test with the sample data provided