# Business CRM System

A portfolio demonstration built with Node.js, Express 5 and SQLite using Node's built-in `node:sqlite` module.

## Requirements
- Node.js 22.13+ (Node 24 recommended)
- Internet connection for first `npm install`

## Run
1. Open terminal in this folder.
2. Run `npm install`
3. Run `npm start`
4. Open http://localhost:3001

The `crm.db` SQLite database is generated automatically with sample leads.

## Demo admin
- Email: `admin@demo.com`
- Password: `Demo123!`

## Included
- Dashboard summary and pipeline value
- Lead creation, search and status management
- Follow-up reminders with completion state
- Persistent SQLite storage

This is a learning/portfolio demo. For production use, add password hashing, CSRF protection, stronger session storage, secure secrets, validation/rate limiting and deployment hardening.
