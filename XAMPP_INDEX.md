# 📖 PathFit XAMPP Integration - Documentation Index

## 🎯 Start Here

### New to this integration?
👉 **[QUICK_START.md](QUICK_START.md)** - 5-minute setup guide

### Want step-by-step instructions?
👉 **[INSTALLATION_CHECKLIST.md](INSTALLATION_CHECKLIST.md)** - Complete checklist

### Need detailed information?
👉 **[XAMPP_SETUP_GUIDE.md](XAMPP_SETUP_GUIDE.md)** - Comprehensive guide

### Want an overview?
👉 **[XAMPP_INTEGRATION_SUMMARY.md](XAMPP_INTEGRATION_SUMMARY.md)** - Full summary

---

## 📁 File Structure

### Configuration
```
config/
└── database.js              # Database mode & connectivity
```

### Services
```
services/
├── databaseService.js       # Unified database service
└── mysqlService.js          # MySQL API client
```

### Backend API
```
xampp-backend/
├── config/
│   └── database.php         # PHP database connection
├── auth/
│   ├── login.php           # User login
│   └── register.php        # User registration
├── users/
│   └── list.php           # Get users
├── lessons/
│   ├── list.php           # Get lessons
│   └── create.php         # Create lesson
├── quizzes/
│   ├── list.php           # Get quizzes
│   └── submit.php         # Submit quiz
├── progress/
│   └── update.php         # Update progress
├── database/
│   └── schema.sql         # Database schema
├── setup.bat              # Windows setup
├── setup.sh               # Mac/Linux setup
├── test-api.html          # API tester
└── .htaccess              # Apache config
```

### Components
```
components/
└── DatabaseModeSelector.js  # UI for mode switching
```

### Examples
```
examples/
└── DatabaseUsageExample.js  # Code examples
```

---

## 🚀 Quick Commands

### Setup
```bash
# Windows (as Administrator)
xampp-backend\setup.bat

# Mac/Linux
sudo ./xampp-backend/setup.sh
```

### Test
```
http://localhost/pathfit-api/test-api.html
```

### Start App
```bash
npm start
npm run android  # or ios
```

---

## 📚 Documentation Files

| File | Purpose | When to Use |
|------|---------|-------------|
| **QUICK_START.md** | 5-minute setup | First time setup |
| **INSTALLATION_CHECKLIST.md** | Step-by-step checklist | Following along |
| **XAMPP_SETUP_GUIDE.md** | Detailed instructions | Need more details |
| **XAMPP_INTEGRATION_SUMMARY.md** | Complete overview | Understanding system |
| **README_DATABASE.md** | Quick reference | Daily usage |
| **examples/DatabaseUsageExample.js** | Code samples | Writing code |

---

## 🎓 Learning Path

### 1. Setup (15 minutes)
1. Read **QUICK_START.md**
2. Follow **INSTALLATION_CHECKLIST.md**
3. Test with **test-api.html**

### 2. Understanding (10 minutes)
1. Read **XAMPP_INTEGRATION_SUMMARY.md**
2. Review **README_DATABASE.md**

### 3. Implementation (20 minutes)
1. Study **examples/DatabaseUsageExample.js**
2. Review **services/databaseService.js**
3. Check **components/DatabaseModeSelector.js**

### 4. Advanced (Optional)
1. Read **XAMPP_SETUP_GUIDE.md** for troubleshooting
2. Customize PHP endpoints
3. Add data synchronization

---

## 🔧 Key Features

✅ **Offline Access** - Works without internet
✅ **Auto Switching** - Smart online/offline detection
✅ **Dual Database** - Firebase + MySQL support
✅ **Easy Setup** - Automated scripts
✅ **REST API** - Complete backend
✅ **Testing Tools** - Built-in API tester
✅ **Documentation** - Comprehensive guides

---

## 🎯 Common Tasks

### Switch Database Mode
```javascript
import { setDatabaseMode, DB_MODE } from './config/database';

await setDatabaseMode(DB_MODE.MYSQL);    // Offline
await setDatabaseMode(DB_MODE.FIREBASE); // Online
await setDatabaseMode(DB_MODE.AUTO);     // Auto
```

### Use Database Service
```javascript
import databaseService from './services/databaseService';

// Login
const user = await databaseService.login(email, password);

// Get data
const lessons = await databaseService.getLessons();
const students = await databaseService.getAllUsers('student');
```

### Test API
```bash
# Open in browser
http://localhost/pathfit-api/test-api.html

# Or use curl
curl -X POST http://localhost/pathfit-api/auth/login.php \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@pathfit.com","password":"admin123"}'
```

---

## 🐛 Troubleshooting

### Issue: Can't connect to API
**Solution:** Check **XAMPP_SETUP_GUIDE.md** → Troubleshooting section

### Issue: Database errors
**Solution:** Check **INSTALLATION_CHECKLIST.md** → Verification section

### Issue: Mobile device connection
**Solution:** Check **QUICK_START.md** → Mobile Device Setup

---

## 📞 Support Resources

1. **Setup Issues** → XAMPP_SETUP_GUIDE.md
2. **Code Examples** → examples/DatabaseUsageExample.js
3. **API Reference** → README_DATABASE.md
4. **Quick Help** → QUICK_START.md

---

## 🎉 Getting Started

**Ready to begin?**

👉 Open **[QUICK_START.md](QUICK_START.md)** and follow the 5-minute setup!

---

## 📊 System Overview

```
┌─────────────────────────────────────────┐
│         React Native App                │
│  (Student/Teacher/Admin Screens)        │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│      Database Service Layer             │
│   (Automatic Online/Offline Switch)     │
└──────┬──────────────────────┬───────────┘
       │                      │
       ▼                      ▼
┌─────────────┐      ┌──────────────────┐
│  Firebase   │      │  XAMPP MySQL     │
│  (Online)   │      │  (Offline)       │
└─────────────┘      └──────────────────┘
```

---

## ✨ What You Get

- **Complete offline functionality**
- **Automatic database switching**
- **REST API backend**
- **User authentication**
- **Data persistence**
- **Testing tools**
- **Full documentation**

---

**Happy coding!** 🚀

For questions or issues, refer to the appropriate documentation file above.
