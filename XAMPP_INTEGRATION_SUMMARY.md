# PathFit XAMPP Database Integration - Summary

## 🎯 What Was Created

Your PathFit app now supports **offline database access** using XAMPP MySQL alongside Firebase. The system automatically switches between online (Firebase) and offline (MySQL) modes.

## 📦 Files Created

### Configuration Files
- `config/database.js` - Database mode configuration and connectivity checking
- `xampp-backend/config/database.php` - PHP database connection

### Service Layer
- `services/databaseService.js` - Unified database service (works with both Firebase and MySQL)
- `services/mysqlService.js` - MySQL API client

### Backend API (PHP)
```
xampp-backend/
├── auth/
│   ├── login.php           # User authentication
│   └── register.php        # User registration
├── users/
│   └── list.php           # Get users list
├── lessons/
│   ├── list.php           # Get lessons
│   └── create.php         # Create lesson
├── quizzes/
│   ├── list.php           # Get quizzes
│   └── submit.php         # Submit quiz answers
├── progress/
│   └── update.php         # Update lesson progress
├── database/
│   └── schema.sql         # MySQL database schema
├── .htaccess              # Apache configuration
├── setup.bat              # Windows setup script
└── test-api.html          # API testing interface
```

### UI Components
- `components/DatabaseModeSelector.js` - UI to switch between database modes

### Documentation
- `XAMPP_SETUP_GUIDE.md` - Detailed setup instructions
- `README_DATABASE.md` - Quick reference guide
- `INSTALLATION_CHECKLIST.md` - Step-by-step checklist
- `examples/DatabaseUsageExample.js` - Code examples

## 🚀 Quick Setup (5 Minutes)

### 1. Install XAMPP
Download from https://www.apachefriends.org/

### 2. Setup Backend
**Windows (Automatic):**
```bash
# Run as Administrator
xampp-backend/setup.bat
```

**Manual (All Platforms):**
Copy `xampp-backend` to `C:\xampp\htdocs\pathfit-api`

### 3. Create Database
1. Start Apache & MySQL in XAMPP Control Panel
2. Open http://localhost/phpmyadmin
3. Run SQL from `xampp-backend/database/schema.sql`

### 4. Test
Open http://localhost/pathfit-api/test-api.html

## 💡 How It Works

### Three Database Modes

1. **AUTO Mode** (Default)
   - Automatically detects internet connectivity
   - Uses Firebase when online
   - Uses MySQL when offline
   - Seamless switching

2. **FIREBASE Mode**
   - Always uses Firebase
   - Requires internet connection
   - Your existing setup

3. **MYSQL Mode**
   - Always uses local XAMPP database
   - Works completely offline
   - No internet required

### Usage in Code

```javascript
import databaseService from './services/databaseService';

// All methods work the same regardless of database mode!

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
  title: 'Fitness Basics',
  description: 'Learn the fundamentals'
});

// Get all students
const students = await databaseService.getAllUsers('student');
```

## 🔧 Configuration

### For Physical Device Testing

1. Find your computer's IP:
   ```bash
   # Windows
   ipconfig
   
   # Mac/Linux
   ifconfig
   ```

2. Update `config/database.js`:
   ```javascript
   host: '192.168.1.100' // Your IP
   ```

3. Ensure same WiFi network

### For Emulator Testing

- Android: Use `10.0.2.2`
- iOS: Use `localhost`

## 📱 Add to Your App

### Option 1: Add Database Mode Selector

```javascript
import DatabaseModeSelector from './components/DatabaseModeSelector';

// In your settings/profile screen:
<DatabaseModeSelector />
```

### Option 2: Programmatic Control

```javascript
import { setDatabaseMode, DB_MODE } from './config/database';

// Force offline mode
await setDatabaseMode(DB_MODE.MYSQL);

// Force online mode
await setDatabaseMode(DB_MODE.FIREBASE);

// Auto mode
await setDatabaseMode(DB_MODE.AUTO);
```

## 🗄️ Database Schema

The MySQL database includes:

- **users** - User accounts (students, teachers, admins)
- **lessons** - Course lessons and content
- **quizzes** - Quiz questions and settings
- **quiz_results** - Student quiz submissions
- **progress** - Lesson completion tracking
- **sessions** - Authentication tokens

## 🧪 Testing

### Test API Endpoints
Open: http://localhost/pathfit-api/test-api.html

### Test in App
1. Start app: `npm start`
2. Register a new user
3. Login
4. Check phpMyAdmin for data
5. Disable WiFi and test offline mode

## 🔐 Default Credentials

**Admin Account:**
- Email: admin@pathfit.com
- Password: admin123

## 📊 API Endpoints

### Authentication
- `POST /auth/register.php` - Register user
- `POST /auth/login.php` - Login user
- `POST /auth/logout.php` - Logout user

### Users
- `GET /users/list.php?role=student` - Get users
- `GET /users/get.php?userId=1` - Get user
- `POST /users/update.php` - Update user

### Lessons
- `GET /lessons/list.php` - Get lessons
- `GET /lessons/get.php?lessonId=1` - Get lesson
- `POST /lessons/create.php` - Create lesson
- `POST /lessons/update.php` - Update lesson
- `POST /lessons/delete.php` - Delete lesson

### Quizzes
- `GET /quizzes/list.php?lessonId=1` - Get quizzes
- `POST /quizzes/submit.php` - Submit quiz

### Progress
- `GET /progress/get.php?userId=1` - Get progress
- `POST /progress/update.php` - Update progress

## 🎨 Features

✅ Automatic online/offline detection
✅ Seamless database switching
✅ Complete REST API
✅ User authentication
✅ Session management
✅ Progress tracking
✅ Quiz system
✅ CORS enabled
✅ Secure password hashing
✅ Easy setup scripts
✅ Testing interface

## 🔄 Migration Path

### Current Code (Firebase Only)
```javascript
import { auth } from './firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';

await signInWithEmailAndPassword(auth, email, password);
```

### New Code (Works Offline)
```javascript
import databaseService from './services/databaseService';

await databaseService.login(email, password);
```

## 🐛 Troubleshooting

### Can't connect to API
- ✅ XAMPP Apache & MySQL running
- ✅ Files in `htdocs/pathfit-api`
- ✅ Port 80 not blocked

### CORS errors
- ✅ `.htaccess` file present
- ✅ Apache `mod_headers` enabled

### Mobile can't connect
- ✅ Use computer's IP, not localhost
- ✅ Same WiFi network
- ✅ Firewall allows connections

### Database errors
- ✅ MySQL running
- ✅ Database `pathfit_db` exists
- ✅ Tables created from schema.sql

## 📚 Next Steps

1. ✅ Follow `INSTALLATION_CHECKLIST.md`
2. ✅ Read `XAMPP_SETUP_GUIDE.md` for details
3. ✅ Check `examples/DatabaseUsageExample.js`
4. ✅ Test with `test-api.html`
5. ✅ Integrate into your screens
6. ✅ Add DatabaseModeSelector to settings

## 🎉 Benefits

- **Offline Access** - App works without internet
- **Automatic Switching** - Seamless online/offline transition
- **Data Persistence** - Local database storage
- **Better Performance** - Faster local queries
- **Development** - Test without internet
- **Reliability** - No dependency on external services

## 📞 Support

Check the documentation files:
- `XAMPP_SETUP_GUIDE.md` - Detailed setup
- `README_DATABASE.md` - Quick reference
- `INSTALLATION_CHECKLIST.md` - Step-by-step guide

## ✨ You're All Set!

Your PathFit app now supports offline database access with XAMPP MySQL. The system will automatically handle switching between Firebase and MySQL based on connectivity.

Happy coding! 🚀
