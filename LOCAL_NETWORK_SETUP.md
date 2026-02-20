# StudyForge AI - Local Network Access Setup Guide

## How to Access Your Website from Other Laptops/Devices on the Same Network

### Method 1: Using Python HTTP Server (Easiest)

1. **Open Command Prompt or PowerShell:**
   - Press `Win + R`
   - Type `cmd` and press Enter

2. **Navigate to your project folder:**
   ```bash
   cd "C:\Users\Asus\OneDrive\Desktop\study planner"
   ```

3. **Start Python HTTP Server:**
   
   **For Python 3 (Recommended):**
   ```bash
   python -m http.server 8000
   ```
   
   **For Python 2:**
   ```bash
   python -m SimpleHTTPServer 8000
   ```

4. **Find Your Computer's IP Address:**
   - Open Command Prompt
   - Type: `ipconfig`
   - Look for "IPv4 Address" under your network adapter (usually starts with 192.168.x.x or 10.x.x.x)
   - Example: `192.168.1.100`

5. **Access from Other Devices:**
   - On any device connected to the same Wi-Fi network
   - Open a web browser
   - Go to: `http://192.168.1.100:8000`
   - Replace `192.168.1.100` with your actual IP address

### Method 2: Using Node.js HTTP Server

1. **Install Node.js** (if not already installed):
   - Download from: https://nodejs.org/

2. **Install http-server globally:**
   ```bash
   npm install -g http-server
   ```

3. **Navigate to project folder:**
   ```bash
   cd "C:\Users\Asus\OneDrive\Desktop\study planner"
   ```

4. **Start server:**
   ```bash
   http-server -p 8000
   ```

5. **Access from other devices:**
   - Use your IP address: `http://YOUR_IP:8000`

### Method 3: Using Live Server (VS Code Extension)

1. **Install VS Code** (if not installed)

2. **Install Live Server Extension:**
   - Open VS Code
   - Go to Extensions (Ctrl+Shift+X)
   - Search for "Live Server"
   - Click Install

3. **Open your project folder in VS Code**

4. **Right-click on `index.html`**
   - Select "Open with Live Server"
   - Note the IP address shown in the terminal

5. **Access from other devices:**
   - Use the IP address shown in VS Code terminal

### Method 4: Using XAMPP (For More Features)

1. **Download and Install XAMPP:**
   - Download from: https://www.apachefriends.org/

2. **Copy your project files:**
   - Copy all files to: `C:\xampp\htdocs\studyforge\`

3. **Start Apache Server:**
   - Open XAMPP Control Panel
   - Click "Start" next to Apache

4. **Access from other devices:**
   - Use: `http://YOUR_IP/studyforge/`

### Troubleshooting

**Firewall Issues:**
- Windows may block the connection
- Allow Python/Node.js through Windows Firewall when prompted
- Or manually allow port 8000:
  1. Open Windows Defender Firewall
  2. Advanced Settings
  3. Inbound Rules → New Rule
  4. Port → TCP → 8000
  5. Allow the connection

**Can't Find IP Address:**
- Make sure all devices are on the same Wi-Fi network
- Try `ipconfig /all` for more details
- Look for the IP address under your active network adapter

**Connection Refused:**
- Check if firewall is blocking
- Ensure server is running
- Verify IP address is correct
- Try using `0.0.0.0` instead of localhost (Python: `python -m http.server 8000 --bind 0.0.0.0`)

**Browser Shows "Connection Timed Out":**
- Check firewall settings
- Verify all devices are on same network
- Try disabling VPN if active
- Check router settings (some routers block device-to-device communication)

### Quick Reference

**Start Server:**
```bash
python -m http.server 8000
```

**Find IP Address:**
```bash
ipconfig
```

**Access URL Format:**
```
http://YOUR_IP_ADDRESS:8000
```

**Example:**
```
http://192.168.1.100:8000
```

### Notes

- The server must be running on your computer for others to access
- All devices must be on the same Wi-Fi network
- The IP address may change when you reconnect to Wi-Fi
- For permanent access, consider using a static IP or deploying to a web server
- This is for local development only - not for public internet access

### Security Note

⚠️ **Important:** This setup allows anyone on your local network to access the website. For production use, deploy to a proper web server with authentication and security measures.
