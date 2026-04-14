# 🚀 PathFit XAMPP Integration - Quick Start

## ⚡ 5-Minute Setup

### Step 1: Install XAMPP (2 minutes)
```
Download: https://www.apachefriends.org/
Install with: ✅ Apache  ✅ MySQL
```

### Step 2: Setup Backend (1 minute)

**Windows:**
```bash
# Right-click and "Run as Administrator"
xampp-backend\setup.bat
```

**Mac/Linux:**
```bash
chmod +x xampp-backend/setup.sh
sudo ./xampp-backend/setup.sh
```

**Or manually copy:**
- Copy `xampp-backend` folder to:
  - Windows: `C:\xampp\htdocs\pathfit-api`
  - Mac: `/Applications/XAMPP/htdocs/pathfit-api`
  - Linux: `/opt/lampp/htdocs/pathfit-api`

### Step 3: Create Database (1 minute)

1. Open XAMPP Control Panel
2. Start **Apache** and **MySQL**
3. Click **Admin** next to MySQL (opens phpMyAdmin)
4. Click **SQL** tab
5. Copy & paste contents of `xampp-backend/database/schema.sql`
6. Click **Go**

### Step 4: Test (1 minute)

Open in browser:
```
http://localhost/pathfit-api/test-api.html
```

Click "Test Connection" - should show "Connected" ✅

---

## 🎯 That's It!

Your app now works offline with XAMPP MySQL!

### Test Login
- Email: `admin@pathfit.com`
- Password: `admin123`

---

## 📱 Mobile Device Setup (Optional)

### Find Your IP Address:

**Windows:**
```bash
ipconfig
# Look for "IPv4 Address" (e.g., 192.168.1.100)
```

**Mac/Linux:**
```bash
ifconfig
# Look for "inet" (e.g., 192.168.1.100)
```

### Update Config:

Edit `config/database.js`:
```javascript
host: '192.168.1.100' // Your IP address
```

**Important:** Device and computer must be on same WiFi!

---

## 🔄 How to Use

### The app automatically switches between:
- **Online** → Uses Firebase
- **Offline** → Uses XAMPP MySQL

### No code changes needed!

Your existing code will work with both databases:

```javascript
import databaseService from './services/databaseService';

// Works online AND offline!
await databaseService.login(email, password);
await databaseService.getLessons();
```

---

## 🎨 Add Database Selector (Optional)

In your settings screen:

```javascript
import DatabaseModeSelector from './components/DatabaseModeSelector';

// In your render:
<DatabaseModeSelector />
```

This lets users manually choose:
- Auto (smart switching)
- Firebase only
- MySQL only

---

## 🧪 Testing

### 1. Test API
```
http://localhost/pathfit-api/test-api.html
```

### 2. Test in App
```bash
npm start
```

### 3. Test Offline
- Disable WiFi
- App should still work!

---

## ✅ Checklist

- [ ] XAMPP installed
- [ ] Apache & MySQL running
- [ ] Backend files copied to htdocs
- [ ] Database created from schema.sql
- [ ] Test page shows "Connected"
- [ ] Can login with admin credentials

---

## 🐛 Problems?

### "Connection refused"
→ Start Apache & MySQL in XAMPP Control Panel

### "Database not found"
→ Import `schema.sql` in phpMyAdmin

### "Can't connect from phone"
→ Use computer's IP address, not localhost
→ Same WiFi network

---

## 📚 More Info

- **Detailed Guide:** `XAMPP_SETUP_GUIDE.md`
- **Full Summary:** `XAMPP_INTEGRATION_SUMMARY.md`
- **Checklist:** `INSTALLATION_CHECKLIST.md`
- **Code Examples:** `examples/DatabaseUsageExample.js`

---

## 🎉 Success!

Your PathFit app now supports:
✅ Offline database access
✅ Automatic online/offline switching
✅ Local data storage
✅ Faster performance

**Happy coding!** 🚀
