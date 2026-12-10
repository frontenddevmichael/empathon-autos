# Supabase auth redirects

The app sends buyers a one-time magic link for registration and login. Both
flows pass an `emailRedirectTo` of `<current origin>/register` or
`<current origin>/login`, so the link lands on the page that can consume it.

Supabase only honours a `redirect_to` that is on the project allow-list.
Everything else falls back to the project **Site URL**. If the link lands on
the Site URL root, `src/main.tsx` forwards the auth hash to `/login` or
`/register` using the flow saved in `localStorage` (`ea-auth-flow`).

## Dashboard settings

Supabase Dashboard → **Authentication** → **URL Configuration**:

- **Site URL:** `https://www.emphatonautos.com`
- **Redirect URLs** (add all of these):

```
http://localhost:5173/login
http://localhost:5173/register
http://127.0.0.1:5199/login
http://127.0.0.1:5199/register
https://empathon-autos.vercel.app/login
https://empathon-autos.vercel.app/register
https://www.emphatonautos.com/login
https://www.emphatonautos.com/register
```

Supabase supports wildcards, so `https://empathon-autos.vercel.app/**` and
`https://www.emphatonautos.com/**` also cover preview deployments and future
routes. Keep the explicit `/login` and `/register` entries so the flow stays
predictable.

## Free-tier note

The built-in mailer on the free tier allows roughly two emails per hour and
does not allow editing the email template. That is why the app uses the
magic-link email rather than a 6-digit code. If the rate limit becomes a
problem, connect a custom SMTP provider under **Authentication** → **Emails**.
