=====================================================
AARADHANA SILVER ERP - DISTRIBUTION PACKAGE
=====================================================

TO DISTRIBUTE THIS APPLICATION VIA PENDRIVE:
============================================

1. Copy the entire folder: F:\Client\ERP_D\erp_d
2. Paste it to your pendrive
3. Give the pendrive to the recipient

FOR THE RECIPIENT:
==================

REQUIREMENTS:
- Windows 10 or later
- Node.js 18+ (download from https://nodejs.org)

INSTALLATION (one-time setup):
1. Copy the folder from pendrive to their computer
2. Open Command Prompt in the folder
3. Run: npm install
4. Wait for installation to complete (2-5 minutes)

RUNNING THE APPLICATION:
Option 1 (Easy): Double-click AaradhanaSilverERP.bat
Option 2 (Manual): Run command: npm run dev

The application will open in their web browser.

=====================================================
ADVANTAGES OF THIS DISTRIBUTION METHOD:
=====================================================

✓ No administrator privileges required
✓ No antivirus/Windows Defender conflicts
✓ Easy to update (just copy the new folder)
✓ Recipient can see/modify source code if needed
✓ Works on any Windows PC with Node.js
✓ No installation required - just copy and run

=====================================================
IF YOU STILL WANT AN EXE FILE:
=====================================================

You must run the build as Administrator due to Windows
security restrictions:

1. Close all running Node/Vite processes
2. Right-click on PowerShell
3. Select "Run as Administrator"
4. Navigate to the project folder
5. Run: npm run electron:build:win

If it still fails, add Windows Defender exclusion:
- Windows Security → Virus & threat protection
- Manage settings → Add or remove exclusions
- Add folder: F:\Client\ERP_D\erp_d

=====================================================
