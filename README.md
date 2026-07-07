# MetaBlock Telegram Lead Management System (Perfex CRM Integration)

A production-ready Telegram Bot and Admin API system built with Node.js, Express, and MongoDB, integrating seamlessly with the **Perfex CRM REST API** (Themesic module).

Whenever a customer messages the Telegram Bot, the bot collects their profile and project requirements step-by-step, checks for duplicates, and creates a Lead in Perfex CRM immediately.

---

## Features

- 🤖 **Interactive Conversation Flow**: Collects name, phone (contact button), email, company, service selection, and requirement description.
- 📱 **Native Keyboard Button Integration**: Enforces Telegram contact sharing button for verified phone collection.
- 🔄 **State Machine**: Multi-step state tracking stored in MongoDB per user to survive server restarts.
- 🛡️ **Duplicate Lead Checking**: Checks the CRM REST API by phone number to prevent duplicate lead pipelines.
- 📊 **Local MongoDB Caching**: Logs all messages, user state histories, lead submissions, and system log entries.
- 📁 **Repository Pattern**: Strict folder structure separating database logic, bot events, REST API, controllers, and services.
- 📝 **Winston Logging**: Rotates error/combined logs and logs major actions to MongoDB.
- 🔗 **Admin API**: REST APIs to monitor users, view sync logs, fetch leads, and trigger manual synchronization.

---

## Folder Structure

```text
telegram-crm/
├── src/
│   ├── config/             # Connection and logger initializations
│   │   ├── db.js
│   │   └── logger.js
│   ├── controllers/        # REST API Controllers (leads, users)
│   │   ├── lead.controller.js
│   │   └── user.controller.js
│   ├── database/           # Reserved for database scripts / seeders
│   ├── middleware/         # Validation and Error handling
│   │   ├── error.middleware.js
│   │   └── validation.middleware.js
│   ├── models/             # Mongoose schemas (users, messages, leads, logs)
│   │   ├── lead.model.js
│   │   ├── log.model.js
│   │   ├── message.model.js
│   │   └── user.model.js
│   ├── routes/             # REST API routes binding
│   │   └── api.routes.js
│   ├── services/           # DB Repositories and external REST integrations
│   │   ├── db.service.js
│   │   └── perfex.service.js
│   ├── telegram/           # Telegram Bot logic & flow handlers
│   │   ├── bot.js
│   │   ├── commands.js
│   │   └── flow.js
│   └── utils/              # Diagnostic utility scripts
│       └── test-connection.js
├── logs/                   # Log file directories (Winston outputs)
├── .env                    # System configurations
├── .env.example            # Environment variables template
├── package.json            # NPM dependencies and runner scripts
├── README.md               # Implementation & user manual
└── server.js               # Entry point of the backend system
```

---

## Installation & Setup

### Prerequisites
- Node.js (v18 or higher recommended)
- MongoDB Server running locally or on Atlas
- Perfex CRM instance with REST API module installed
- Telegram Bot Token (obtained from [@BotFather](https://t.me/BotFather))

### 1. Clone & Install Dependencies
Navigate to your workspace directory and install dependencies:
```bash
cd telegram-crm
npm install
```

### 2. Configure Environment Variables
Copy the template and edit the fields in `.env`:
```bash
cp .env.example .env
```

```ini
PORT=5000
NODE_ENV=development
JWT_SECRET=fb839cd3728646b9a89d71c779cf49de2b0db2284724b17bc6d5d5402f1ba8e5

MONGO_URI=mongodb://127.0.0.1:27017/telegram_crm
BOT_TOKEN=YOUR_TELEGRAM_BOT_TOKEN

PERFEX_API_URL=https://erp.metablocktech.com/api
PERFEX_API_TOKEN=YOUR_PERFEX_API_TOKEN

# Can be a Name (string) or standard CRM ID (integer)
PERFEX_LEAD_SOURCE=Telegram
PERFEX_LEAD_STATUS=New
PERFEX_DEFAULT_ASSIGNED=1
```

### 3. Run System Diagnostics
Run the connection helper script to verify all connections:
```bash
node src/utils/test-connection.js
```
Expected output:
```text
1️⃣ Checking MongoDB Connection...
   ✅ MongoDB Connected Successfully!
2️⃣ Checking Telegram Bot...
   ✅ Telegram Bot Connection Valid! (Bot: @MetaBlockLeadBot)
3️⃣ Checking Perfex CRM REST API Connection...
   ✅ Perfex CRM Connection Successful!
🎉 DIAGNOSTICS SUCCESSFUL: All systems green! 🎉
```

### 4. Running the Server

#### For Development (with Auto-Reload):
```bash
npm run dev
```

#### For Production:
```bash
npm start
```

---

## Telegram Bot Conversation Flow

1. **Start Flow**: User types `/start`. The bot greets them and asks:
   > "Welcome to MetaBlock Technologies. What is your Full Name?"
2. **Name collection**: User sends full name text. Bot advances to step 3 and prompts:
   > "Hi [Name], please share your phone number using the contact button below."
   > *(Displays native keyboard button: `📱 Share Mobile Number`)*
3. **Phone number verification**: Enforces contact button sharing (typing is blocked with a prompt reminder). User shares contact. Bot requests email:
   > "Please enter your Email Address (Optional), or click Skip Email below."
   > *(Displays reply keyboard button: `Skip Email ⏭️`)*
4. **Email Address (Optional)**: User enters email or clicks "Skip Email". Emails are validated. Bot requests company name:
   > "Please enter your Company Name (Optional), or click Skip Company below."
   > *(Displays reply keyboard button: `Skip Company ⏭️`)*
5. **Company Name (Optional)**: User enters company name or clicks "Skip Company". Bot displays inline keyboard for services:
   > "Please select the service you require:"
   > *(Displays inline buttons: Website, Mobile App, CRM, ERP, Digital Marketing, SEO, Other)*
6. **Service selection**: User clicks service. Bot updates screen to show choice and prompts description:
   > "Please describe your requirement in detail."
7. **Requirement description**: User inputs description. 
   - Bot displays: "Processing your request... Please wait."
   - Server runs a duplicate check on the Perfex CRM REST API using phone number.
   - If lead exists: Message sent "Our team has already received your request."
   - If new lead: Server creates a lead inside the CRM immediately and registers the lead locally. Bot replies:
     > "Thank you. Your request has been submitted successfully. Our team will contact you shortly."

---

## Admin REST API Reference

All routes are prefixed with `/api`. Returns JSON payloads.

| Method | Endpoint | Description | Query/Body Params |
| :--- | :--- | :--- | :--- |
| **GET** | `/status` | Server status check | None |
| **GET** | `/status/crm` | Health check Perfex connection | None |
| **GET** | `/users` | Get all Telegram users and states | None |
| **GET** | `/users/:id` | Get specific user profile + messages | None |
| **POST** | `/users/:id/reset` | Reset a user's conversational flow | None |
| **GET** | `/leads` | List all local synced leads | None |
| **POST** | `/leads/sync` | Manually sync/push user details to CRM | `{ "telegramId": "chat_id" }` |
| **GET** | `/logs` | Retrieve database audit logs | `limit` (default: 50) |

---

## MongoDB Schema Definitions

### 1. Users Collection (`users`)
Tracks the current step/state of the registration flow:
```json
{
  "telegramId": "123456789",
  "username": "johndoe",
  "firstName": "John",
  "lastName": "Doe",
  "fullName": "John Doe",
  "phone": "+919358593003",
  "email": "john@domain.com",
  "company": "John Doe Ltd",
  "service": "Website Development",
  "requirement": "Require a modern, dynamic iGaming website...",
  "currentState": "COMPLETED",
  "createdAt": "2026-07-07T05:50:00Z",
  "updatedAt": "2026-07-07T05:52:30Z"
}
```

### 2. Messages Collection (`messages`)
Audit trail storing both bot and user messages:
```json
{
  "telegramId": "123456789",
  "sender": "user",
  "messageText": "Website Development",
  "rawMessage": { ... },
  "createdAt": "2026-07-07T05:51:10Z"
}
```

### 3. Leads Collection (`leads`)
Map representing created Leads in Perfex CRM:
```json
{
  "perfexLeadId": 4512,
  "telegramId": "123456789",
  "fullName": "John Doe",
  "phone": "+919358593003",
  "email": "john@domain.com",
  "company": "John Doe Ltd",
  "service": "Website Development",
  "requirement": "Require a modern, dynamic iGaming website...",
  "status": "New",
  "source": "Telegram",
  "responseRaw": { ... },
  "createdAt": "2026-07-07T05:52:32Z"
}
```

---

## Production Deployment Guide

We recommend using **PM2 (Process Manager 2)** and **Nginx** for a robust production deployment.

### 1. Process Management (PM2)
Install PM2 globally:
```bash
sudo npm install -y pm2 -g
```

Start the application with PM2:
```bash
pm2 start server.js --name "telegram-crm-app" --update-env
```

Ensure PM2 starts automatically on system reboot:
```bash
pm2 startup
pm2 save
```

To monitor logs in production:
```bash
pm2 logs telegram-crm-app
```

### 2. Setting up Nginx Reverse Proxy
To secure your Admin API and webhook endpoints, set up Nginx as a reverse proxy with SSL (Let's Encrypt).

Example Nginx server block:
```nginx
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Deploy SSL using Certbot:
```bash
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d api.yourdomain.com
```

### 3. Log Maintenance
The application writes logs to the `logs/` directory. File sizes are capped at 5MB with a maximum rotation of 5 files per channel (`combined.log` and `error.log`). 

To prune system-level logs from PM2 automatically:
```bash
pm2 install pm2-logrotate
```
This guarantees server storage doesn't fill up.
