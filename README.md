<<<<<<< HEAD
# NearFix

NearFix is a Pakistani local services marketplace built with Next.js App
Router, TypeScript, Tailwind CSS, and MongoDB through Mongoose.

## Getting started

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and set `MONGODB_URI` and
   `NEXTAUTH_SECRET`.
3. Start the development server with `npm run dev`.
4. Open `http://localhost:3000`.

The Mongoose connection helper is in `src/lib/db.ts`; the initial database
schemas are in `src/models/`.

To insert the six service categories, 36 cities (including 31 in Sindh), and
twenty demo providers into the configured database, run
`npm run seed -- --confirm`. This writes sample records to MongoDB; use a
development database when possible.

To create or update an administrator account, set `ADMIN_EMAIL` and
`ADMIN_PASSWORD` in `.env.local` (the password must be at least 12 characters)
before running the seed command. The admin portal is available at
`http://localhost:3000/dashboard/admin`; administrator sign-in is at
`http://localhost:3000/admin/login`.
=======
# nearfix
NearFix is a modern local-services marketplace that connects customers with trusted service professionals. Discover, compare, and book nearby experts for home services, with a focus on Sindh, Pakistan
>>>>>>> 4f6fd5189761bbb9ae93c902252518f24eea1c6a
