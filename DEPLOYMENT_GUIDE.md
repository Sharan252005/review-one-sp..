# StudyForge AI - Deployment Guide

## How to Deploy to Google Cloud Platform (Google Sites / Firebase / Google App Engine)

### Option 1: Firebase Hosting (Recommended for Static Sites)

#### Prerequisites:
1. Google account
2. Node.js installed on your computer
3. Firebase CLI installed

#### Steps:

1. **Install Firebase CLI:**
   ```bash
   npm install -g firebase-tools
   ```

2. **Login to Firebase:**
   ```bash
   firebase login
   ```

3. **Initialize Firebase in your project:**
   ```bash
   cd "study planner"
   firebase init hosting
   ```
   - Select "Use an existing project" or create a new one
   - Set public directory as: `.` (current directory)
   - Configure as single-page app: `No`
   - Set up automatic builds: `No`

4. **Create `firebase.json` file:**
   ```json
   {
     "hosting": {
       "public": ".",
       "ignore": [
         "firebase.json",
         "**/.*",
         "**/node_modules/**"
       ],
       "rewrites": [
         {
           "source": "**",
           "destination": "/index.html"
         }
       ]
     }
   }
   ```

5. **Deploy:**
   ```bash
   firebase deploy --only hosting
   ```

6. **Your site will be live at:**
   `https://your-project-id.web.app`

---

### Option 2: Google Cloud Storage + Cloud CDN (Static Website Hosting)

#### Steps:

1. **Create a Google Cloud Project:**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project

2. **Enable Cloud Storage:**
   - Navigate to Cloud Storage
   - Create a new bucket
   - Name it: `studyforge-ai` (or your choice)
   - Set location type: `Multi-region`
   - Set storage class: `Standard`

3. **Upload Files:**
   - Upload all HTML, CSS, JS files to the bucket
   - Make bucket public (Permissions tab)

4. **Enable Static Website Hosting:**
   - Go to bucket settings
   - Edit website configuration
   - Set main page: `index.html`
   - Set error page: `index.html`

5. **Your site URL:**
   `https://storage.googleapis.com/your-bucket-name/index.html`

---

### Option 3: Google App Engine (For Future Backend Integration)

1. **Create `app.yaml` file:**
   ```yaml
   runtime: python39

   handlers:
   - url: /
     static_files: index.html
     upload: index.html
   
   - url: /(.*)
     static_files: \1
     upload: (.*)
   ```

2. **Deploy:**
   ```bash
   gcloud app deploy
   ```

---

### Option 4: GitHub Pages (Easiest Free Option)

1. **Create GitHub Repository:**
   - Create new repository on GitHub
   - Upload all files

2. **Enable GitHub Pages:**
   - Go to repository Settings
   - Scroll to Pages section
   - Select source branch: `main`
   - Select folder: `/root`

3. **Your site will be at:**
   `https://your-username.github.io/study-planner/`

---

## Important Notes for Production:

### Security Improvements Needed:

1. **Admin Authentication:**
   - Change default admin password in `admin.js`
   - Implement secure authentication (OAuth, JWT)
   - Use environment variables for credentials

2. **Backend Integration:**
   - Current setup uses localStorage (browser-only)
   - For multi-user, implement:
     - Backend API (Node.js, Python, etc.)
     - Database (Firestore, MongoDB, PostgreSQL)
     - User authentication system
     - File storage (Cloud Storage, S3)

3. **Email Service:**
   - Currently uses mailto links
   - Integrate EmailJS or backend email service:
     ```javascript
     // Using EmailJS (add to help form)
     emailjs.send('service_id', 'template_id', {
       to_email: 'sharantv25@gmail.com',
       from_name: name,
       from_email: email,
       subject: subject,
       message: message
     });
     ```

4. **File Storage:**
   - Large files in localStorage is not scalable
   - Use Cloud Storage (Google Cloud Storage, Firebase Storage)
   - Implement file upload to cloud storage

### Recommended Architecture:

```
Frontend (Current HTML/CSS/JS)
    ↓
Backend API (Node.js/Express or Python/Flask)
    ↓
Database (Firestore/PostgreSQL)
    ↓
Storage (Cloud Storage for files)
    ↓
Email Service (SendGrid/Mailgun/EmailJS)
```

### Quick EmailJS Integration:

1. **Sign up at EmailJS:** https://www.emailjs.com/
2. **Add to `dashboard.html` head:**
   ```html
   <script src="https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js"></script>
   ```
3. **Update `submitHelpRequest` function:**
   ```javascript
   emailjs.init("YOUR_PUBLIC_KEY");
   emailjs.send("YOUR_SERVICE_ID", "YOUR_TEMPLATE_ID", {
     to_email: "sharantv25@gmail.com",
     from_name: name,
     from_email: email,
     subject: subject,
     message: message
   });
   ```

---

## Next Steps:

1. **Choose deployment method** (Firebase Hosting recommended)
2. **Update admin password** in `admin.js`
3. **Set up EmailJS** for help requests
4. **Test all features** after deployment
5. **Monitor usage** via admin panel
6. **Plan backend migration** for scalability

---

## Support:

For issues or questions, contact: sharantv25@gmail.com
