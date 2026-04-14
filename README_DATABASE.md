# PathFit Database Integration

## Quick Start

### 1. Install XAMPP
Download and install XAMPP from https://www.apachefriends.org/

### 2. Setup Database
1. Start Apache and MySQL in XAMPP Control Panel
2. Open phpMyAdmin (http://localhost/phpmyadmin)
3. Run the SQL script from `xampp-backend/database/schema.sql`

### 3. Setup Backend API
Copy `xampp-backend` folder to `C:\xampp\htdocs\pathfit-api` (Windows)

### 4. Test Connection
Visit: http://localhost/pathfit-api/auth/login.php

## Database Modes

The app supports three modes:

- **AUTO** (default): Automatically switches between Firebase and MySQL based on internet connectivity
- **FIREBASE**: Always uses Firebase (requires internet)
- **MYSQL**: Always uses local XAMPP database (works offline)

## Usage in Code

```javascript
import databaseService from './services/databaseService';

// Register
await databaseService.register(email, password, 'student', {
  firstName: 'John',
  lastName: 'Doe'
});

// Login
const user = await databaseService.login(email, password);

// Get lessons
const lessons = await databaseService.getLessons();

// Create lesson
await databaseService.createLesson({
  title: 'Lesson Title',
  description: 'Description',
  content: 'Content here'
});
```

## File Structure

```
├── config/
│   └── database.js              # Database mode configuration
├── services/
│   ├── databaseService.js       # Unified database service
│   └── mysqlService.js          # MySQL API client
├── components/
│   └── DatabaseModeSelector.js  # UI component to switch modes
├── xampp-backend/
│   ├── config/
│   │   └── database.php         # PHP database connection
│   ├── auth/
│   │   ├── login.php
│   │   └── register.php
│   ├── users/
│   │   └── list.php
│   ├── lessons/
│   │   ├── list.php
│   │   └── create.php
│   └── database/
│       └── schema.sql           # Database schema
└── examples/
    └── DatabaseUsageExample.js  # Usage examples
```

## API Endpoints

### Authentication
- POST `/auth/register.php` - Register new user
- POST `/auth/login.php` - Login user
- POST `/auth/logout.php` - Logout user

### Users
- GET `/users/list.php?role=student` - Get all users (optional role filter)
- GET `/users/get.php?userId=1` - Get specific user
- POST `/users/update.php` - Update user

### Lessons
- GET `/lessons/list.php` - Get all lessons
- GET `/lessons/get.php?lessonId=1` - Get specific lesson
- POST `/lessons/create.php` - Create lesson
- POST `/lessons/update.php` - Update lesson
- POST `/lessons/delete.php` - Delete lesson

## Testing on Mobile Device

1. Find your computer's IP address:
   ```bash
   # Windows
   ipconfig
   
   # Mac/Linux
   ifconfig
   ```

2. Update `config/database.js`:
   ```javascript
   host: '192.168.1.100' // Your computer's IP
   ```

3. Ensure both devices are on the same WiFi network

## Default Admin Account

- Email: admin@pathfit.com
- Password: admin123

## Troubleshooting

### Can't connect to MySQL
- Ensure XAMPP MySQL is running
- Check port 3306 is not blocked

### CORS errors
- Verify `.htaccess` file is in place
- Check Apache has mod_headers enabled

### Mobile device can't connect
- Use computer's IP address, not localhost
- Check firewall settings
- Ensure same WiFi network

## Next Steps

1. Add DatabaseModeSelector component to settings screen
2. Implement data synchronization
3. Add offline caching
4. Create more API endpoints as needed

For detailed setup instructions, see `XAMPP_SETUP_GUIDE.md`
