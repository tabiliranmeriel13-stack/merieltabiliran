# XAMPP Database Integration Setup Guide

This guide will help you set up offline database access using XAMPP MySQL for the PathFit application.

## Prerequisites

1. **Install XAMPP**
   - Download from: https://www.apachefriends.org/
   - Install with Apache and MySQL components
   - Start Apache and MySQL from XAMPP Control Panel

## Step 1: Database Setup

1. **Open phpMyAdmin**
   - Start XAMPP Control Panel
   - Click "Admin" button next to MySQL
   - Or navigate to: http://localhost/phpmyadmin

2. **Import Database Schema**
   - In phpMyAdmin, click "SQL" tab
   - Copy the contents of `xampp-backend/database/schema.sql`
   - Paste and click "Go" to execute
   - This creates the `pathfit_db` database with all tables

## Step 2: Backend API Setup

1. **Copy Backend Files to XAMPP**
   ```bash
   # Copy the xampp-backend folder to XAMPP's htdocs directory
   # Windows: C:\xampp\htdocs\pathfit-api
   # Mac: /Applications/XAMPP/htdocs/pathfit-api
   # Linux: /opt/lampp/htdocs/pathfit-api
   ```

   Or manually:
   - Navigate to your XAMPP installation folder
   - Go to `htdocs` directory
   - Create a new folder named `pathfit-api`
   - Copy all files from `xampp-backend` into `pathfit-api`

2. **Verify API Access**
   - Open browser and go to: http://localhost/pathfit-api/auth/login.php
   - You should see a JSON response (even if it's an error about incomplete data)

## Step 3: Configure Mobile App

### For Testing on Physical Device

1. **Find Your Computer's IP Address**
   
   Windows:
   ```bash
   ipconfig
   # Look for "IPv4 Address" (e.g., 192.168.1.100)
   ```
   
   Mac/Linux:
   ```bash
   ifconfig
   # Look for "inet" address (e.g., 192.168.1.100)
   ```

2. **Update MySQL Configuration**
   - Open `config/database.js`
   - Change `host: 'localhost'` to `host: '192.168.1.100'` (your IP)

3. **Allow Firewall Access**
   - Windows: Allow Apache through Windows Firewall
   - Mac: System Preferences > Security & Privacy > Firewall > Allow Apache

### For Testing on Emulator/Simulator

- Android Emulator: Use `10.0.2.2` instead of `localhost`
- iOS Simulator: Use `localhost` (works directly)

## Step 4: Database Mode Configuration

The app supports three database modes:

1. **Firebase Mode** - Always use Firebase (requires internet)
2. **MySQL Mode** - Always use XAMPP MySQL (offline)
3. **Auto Mode** - Automatically switch based on connectivity (default)

### Switching Database Modes

Add a settings screen or use AsyncStorage directly:

```javascript
import { setDatabaseMode, DB_MODE } from './config/database';

// Set to MySQL for offline
await setDatabaseMode(DB_MODE.MYSQL);

// Set to Firebase for online
await setDatabaseMode(DB_MODE.FIREBASE);

// Set to Auto (default)
await setDatabaseMode(DB_MODE.AUTO);
```

## Step 5: Testing

1. **Test Backend API**
   ```bash
   # Test registration
   curl -X POST http://localhost/pathfit-api/auth/register.php \
     -H "Content-Type: application/json" \
     -d '{"email":"test@test.com","password":"test123","role":"student"}'
   ```

2. **Test in App**
   - Start your React Native app
   - Try registering a new user
   - Try logging in
   - Check XAMPP MySQL database to see if data is saved

## Default Credentials

- **Admin Account**
  - Email: admin@pathfit.com
  - Password: admin123

## Troubleshooting

### Connection Refused
- Ensure XAMPP Apache and MySQL are running
- Check if port 80 (Apache) and 3306 (MySQL) are not blocked
- Verify firewall settings

### CORS Errors
- The PHP files include CORS headers
- If issues persist, check Apache configuration

### Database Connection Failed
- Verify MySQL is running in XAMPP
- Check database credentials in `xampp-backend/config/database.php`
- Default: username=root, password=empty

### Mobile Device Can't Connect
- Ensure device and computer are on same WiFi network
- Use computer's IP address, not localhost
- Check firewall allows incoming connections

## File Structure

```
xampp-backend/
├── config/
│   └── database.php          # Database connection
├── auth/
│   ├── login.php            # User login
│   └── register.php         # User registration
├── users/
│   └── list.php             # Get all users
├── lessons/
│   ├── list.php             # Get all lessons
│   └── create.php           # Create lesson
└── database/
    └── schema.sql           # Database schema
```

## Next Steps

1. Add more API endpoints as needed (quizzes, progress, etc.)
2. Implement data synchronization between Firebase and MySQL
3. Add offline data caching
4. Create admin panel for database management

## Support

For issues or questions:
- Check XAMPP error logs: `xampp/apache/logs/error.log`
- Check MySQL logs in XAMPP Control Panel
- Verify PHP version compatibility (PHP 7.4+ recommended)
