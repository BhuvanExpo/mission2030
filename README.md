# Mission 2030

Personal dashboard for daily missions, a calendar, reminders and progress tracking.

- Run tests with Node 22+ using `npm test`. Use `vercel dev` with a separate development database for local work.
- Vercel routes requests through api/dashboard.js. The browser UI, service worker and routes are in lib/dashboard.js.
- Production requires a random MISSION_SECRET in Vercel. Never commit it. The private password is generated separately during provisioning. Rotate both the password and storage binding when rotating the secret.
- The Supabase gateway checks a server credential before accessing the dedicated vercel_dashboard row. The existing daily-reminder function and scheduled job handle phone alerts. Files in supabase/ document the deployed functions and incremental schema changes against the existing Mission 2030 project. They are not a standalone Supabase bootstrap.
- Use Settings > Export backup on the original site and Settings > Import on the new site to transfer data. Import replaces all records on the destination. Enable notifications separately per origin.
