# 🎓 PathFit - XAMPP Offline Database Integration

## 🌟 Overview

PathFit now supports **offline database access** using XAMPP MySQL alongside Firebase. The app automatically switches between online and offline modes, ensuring uninterrupted access to your fitness education platform.

---

## ⚡ Quick Start

### 1️⃣ Install XAMPP
Download from: https://www.apachefriends.org/

### 2️⃣ Run Setup Script

**Windows:**
```bash
xampp-backend\setup.bat
```

**Mac/Linux:**
```bash
sudo ./xampp-backend/setup.sh
```

### 3️⃣ Create Database
1. Start Apache & MySQL in XAMPP
2. Open http://localhost/phpmyadmin
3. Import `xampp-backend/database/schema.sql`

### 4️⃣ Test
Open: http://localhost/pathfit-api/test-api.html

**✅ Done! Your app now works offline!**

---

## 📖 Documentation

| Document | Description |
|----------|-------------|
| **[QUICK_START.md](QUICK_START.md)** | 5-minute setup guide |
| **[XAMPP_INDEX.md](XAMPP_INDEX.md)** | Complete documentation index |
| **[INSTALLATION_CHECKLIST.md](INSTALLATION_CHECKLIST.md)** | Step-by-step checklist |
| **[XAMPP_SETUP_GUIDE.md](XAMPP_SETUP_GUIDE.md)** | Detailed setup instructions |
| **[XAMPP_INTEGRATION_SUMMARY.md](XAMPP_INTEGRATION_SUMMARY.md)** | Full system overview |
| **[README_DATABASE.md](README_DATABASE.md)** | API reference & usage |

---

## 🎯 Features

### ✅ Offline Access
Work without internet connection using local MySQL database

### ✅ Automatic Switching
Seamlessly switches between Firebase (online) and MySQL (offline)

### ✅ Complete API
Full REST API for all app functionality

### ✅ Easy Setup
Automated setup scripts for Windows, Mac, and Linux

### ✅ Testing Tools
Built-in API testing interface

### ✅ Data Persistence
All data stored locally for offline access

---

## 🔄 How It Works

```
┌──────────────────────────────────────────────┐
│           React Native App                   │
│     (Your existing screens & code)           │
└───────────────────┬──────────────────────────┘
                    │
                    ▼
┌──────────────────────────────────────────────┐
│        Database Service Layer                │
│   (Automatic Online/Offline Detection)       │
└──────┬────────────────────────────┬──────────┘
       │                            │
       ▼                            ▼
┌─────────────┐            ┌────────────────┐
│  Firebase   │            │  XAMPP MySQL   │
│  (Online)   │            │  (Offline)     │
└─────────────┘            └────────────────┘
```

### Three Modes:

1. **AUTO** (Default) - Automatically switches based on connectivity
2. **FIREBASE** - Always use Firebase (requires internet)
3. **MYSQL** - Always use local database (works offline)

---

## 💻 Usage

### Basic Example

```javascript
import databaseService from './services/databaseService';

// Register user (works online & offline!)
await databaseService.register(
  'student@example.com',
  'password123',
  'student',
  {
    firstName: 'John',
    lastName: 'Doe',
    studentId: '2024001',
    section: 'A'
  }
);

// Login
const user = await databaseService.login(email, password);

// Get lessons
const lessons = await databaseService.getLessons();

// Get all students
const students = await databaseService.getAllUsers('student');
```

### Switch Database Mode

```javascript
import { setDatabaseMode, DB_MODE } from './config/database';

// Force offline mode
await setDatabaseMode(DB_MODE.MYSQL);

// Force online mode
await setDatabaseMode(DB_MODE.FIREBASE);

// Auto mode (default)
await setDatabaseMode(DB_MODE.AUTO);
```

### Add UI Selector

```javascript
import DatabaseModeSelector from './components/DatabaseModeSelector';

// In your settings screen:
<DatabaseModeSelector />
```

---

## 🗄️ Database Schema

- **users** - Student, teacher, and admin accounts
- **lessons** - Course content and materials
- **quizzes** - Quiz questions and settings
- **quiz_results** - Student quiz submissions
- **progress** - Lesson completion tracking
- **sessions** - Authentication tokens

---

## 🔌 API Endpoints

### Authentication
- `POST /auth/register.php` - Register new user
- `POST /auth/login.php` - Login user
- `POST /auth/logout.php` - Logout user

### Users
- `GET /users/list.php?role=student` - Get users
- `POST /users/update.php` - Update user

### Lessons
- `GET /lessons/list.php` - Get all lessons
- `POST /lessons/create.php` - Create lesson
- `POST /lessons/update.php` - Update lesson

### Quizzes
- `GET /quizzes/list.php?lessonId=1` - Get quizzes
- `POST /quizzes/submit.php` - Submit quiz

### Progress
- `GET /progress/get.php?userId=1` - Get progress
- `POST /progress/update.php` - Update progress

---

## 🧪 Testing

### Test API
```
http://localhost/pathfit-api/test-api.html
```

### Test in App
```bash
npm start
npm run android  # or ios
```

### Test Offline
1. Disable WiFi
2. App should continue working with local database

---

## 📱 Mobile Device Setup

### Find Your IP Address

**Windows:**
```bash
ipconfig
```

**Mac/Linux:**
```bash
ifconfig
```

### Update Configuration

Edit `config/database.js`:
```javascript
host: '192.168.1.100' // Your computer's IP
```

**Note:** Device and computer must be on same WiFi network

---

## 🔐 Default Credentials

**Admin Account:**
- Email: `admin@pathfit.com`
- Password: `admin123`

---

## 🐛 Troubleshooting

### Connection Issues
- Ensure XAMPP Apache & MySQL are running
- Check firewall settings
- Verify port 80 and 3306 are not blocked

### Database Issues
- Import schema.sql in phpMyAdmin
- Check database credentials (root/empty password)
- Verify database `pathfit_db` exists

### Mobile Connection Issues
- Use computer's IP address, not localhost
- Ensure same WiFi network
- Check firewall allows incoming connections

**For detailed troubleshooting, see [XAMPP_SETUP_GUIDE.md](XAMPP_SETUP_GUIDE.md)**

---

## 📂 File Structure

```
pathfit/
├── config/
│   └── database.js                    # Database configuration
├── services/
│   ├── databaseService.js             # Unified database service
│   └── mysqlService.js                # MySQL API client
├── components/
│   └── DatabaseModeSelector.js        # UI component
├── examples/
│   └── DatabaseUsageExample.js        # Code examples
├── xampp-backend/
│   ├── auth/                          # Authentication endpoints
│   ├── users/                         # User management
│   ├── lessons/                       # Lesson management
│   ├── quizzes/                       # Quiz management
│   ├── progress/                      # Progress tracking
│   ├── database/schema.sql            # Database schema
│   ├── setup.bat                      # Windows setup
│   ├── setup.sh                       # Mac/Linux setup
│   └── test-api.html                  # API tester
└── docs/
    ├── QUICK_START.md                 # Quick setup guide
    ├── XAMPP_INDEX.md                 # Documentation index
    ├── INSTALLATION_CHECKLIST.md      # Setup checklist
    ├── XAMPP_SETUP_GUIDE.md          # Detailed guide
    └── XAMPP_INTEGRATION_SUMMARY.md  # System overview
```

---

## 🎓 Learning Resources

### For Beginners
1. Start with **[QUICK_START.md](QUICK_START.md)**
2. Follow **[INSTALLATION_CHECKLIST.md](INSTALLATION_CHECKLIST.md)**

### For Developers
1. Read **[XAMPP_INTEGRATION_SUMMARY.md](XAMPP_INTEGRATION_SUMMARY.md)**
2. Study **[examples/DatabaseUsageExample.js](examples/DatabaseUsageExample.js)**

### For Troubleshooting
1. Check **[XAMPP_SETUP_GUIDE.md](XAMPP_SETUP_GUIDE.md)**
2. Review **[README_DATABASE.md](README_DATABASE.md)**

---

## 🚀 Next Steps

1. ✅ Complete setup using **[QUICK_START.md](QUICK_START.md)**
2. ✅ Test API with **test-api.html**
3. ✅ Add DatabaseModeSelector to your app
4. ✅ Update screens to use databaseService
5. ✅ Test offline functionality

---

## 🌟 Benefits

- **Work Anywhere** - No internet required
- **Better Performance** - Faster local queries
- **Data Security** - Local data storage
- **Reliability** - No external dependencies
- **Development** - Test without internet
- **User Experience** - Seamless offline/online transition

---

## 📞 Support

For detailed help, refer to:
- **Setup Issues** → [XAMPP_SETUP_GUIDE.md](XAMPP_SETUP_GUIDE.md)
- **Code Examples** → [examples/DatabaseUsageExample.js](examples/DatabaseUsageExample.js)
- **API Reference** → [README_DATABASE.md](README_DATABASE.md)
- **Quick Help** → [QUICK_START.md](QUICK_START.md)

---

## 📄 License

This integration is part of the PathFit project.

---

## 🎉 Ready to Start?

👉 **Open [QUICK_START.md](QUICK_START.md) and get started in 5 minutes!**

---

**Made with ❤️ for PathFit**

*Empowering fitness education, online and offline.*
