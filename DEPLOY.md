# Putting Room Planner online (production guide)

You need two free services: **a host** for the website files, and **Supabase** (already used) for login and saved designs.

## 1. Where to host

| Host | Free? | Good for | Notes |
|---|---|---|---|
| **Vercel** (recommended) | Yes, "Hobby" plan | Fastest setup for Vite/React, link like `your-app.vercel.app` | The Hobby plan is for personal, non-commercial use, which covers a class project. Check Vercel's current terms before using it for a business. |
| **Netlify** | Yes | Same idea, drag-and-drop or Git | `public/_redirects` is already included. |
| **Cloudflare Pages** | Yes | Unlimited bandwidth on free plan, allows commercial use | Add a `_redirects` rule (already included). |

All three build the same way: **build command `npm run build`, output folder `dist`**.

## 2. Deploy on Vercel (step by step)

1. Create a free account at https://vercel.com (sign up with GitHub).
2. Put the project on GitHub: create an empty repo at https://github.com/new, then in the project folder run
   ```bash
   git init
   git add .
   git commit -m "Room Planner"
   git branch -M main
   git remote add origin https://github.com/YOUR-NAME/room-planner.git
   git push -u origin main
   ```
   (`.env` is in `.gitignore`, so your keys are not uploaded. That is correct.)
3. On Vercel: **Add New > Project > Import** your repo. Framework should show **Vite**. Leave build command and output as they are.
4. Open **Environment Variables** and add both (copy the values from your local `.env`):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Click **Deploy**. In about a minute you get a link like `https://room-planner-xxxx.vercel.app`.
6. Every later `git push` redeploys automatically. If you change an environment variable, press **Redeploy** (variables are read when the site is built).

`vercel.json` is already set so links such as `/shared/...` and `/design/...` still work after a page refresh.

## 3. Tell Supabase about your live address (required for login)

In Supabase open **Authentication > URL Configuration**:
- **Site URL**: `https://your-app.vercel.app`
- **Redirect URLs**: add `https://your-app.vercel.app/**` and keep `http://localhost:5173/**` for testing.

Then open **Authentication > Providers > Email**. For a demo with many testers, switch **Confirm email** off (Supabase's built-in email sender only sends a few emails per hour). If you keep it on, users must click the link in their email before signing in.

### Make sure the table is readable (fixes "permission denied for table designs")
Supabase no longer exposes new tables automatically. Run `supabase/fix-permission-denied.sql` once in **SQL Editor** (new projects: `schema.sql` already includes it):

```sql
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.designs to authenticated;
grant execute on function public.get_shared_design(uuid) to anon, authenticated;
```

## 4. Google sign-in on the live site

1. Google Cloud Console > **APIs & Services > Credentials** > your OAuth client (Web application).
2. **Authorized JavaScript origins**: add `https://your-app.vercel.app` (and `http://localhost:5173`).
3. **Authorized redirect URIs**: must contain exactly your Supabase callback, `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback` (shown in Supabase under Authentication > Providers > Google).
4. Supabase > Authentication > Providers > Google: paste Client ID and Secret, switch on.

### Why Google shows `xxxx.supabase.co` instead of "Room Planner"
Sign-in goes through your Supabase project's address, and until Google has verified your app's name and logo it shows that address in "to continue to ...". To show your app name instead:
1. In Google Cloud Console open **Google Auth Platform > Branding**. Set the app name, logo, support email and authorised domain, and add the links to your **home page**, **Privacy policy** (`https://your-app.vercel.app/privacy`) and **Terms** (`https://your-app.vercel.app/terms`). Both pages are built into the app. The contact email shown on them is set in `src/config.js`.
2. Submit the app for verification (publishing status "In production"). Google reviews this by hand and it can take several days.
3. The other way, which costs money, is a Supabase **custom domain**, so Google shows your own address instead.

For a class demo it is fine to leave it as is, and to tell testers what they will see. Email + password and guest mode work without any of this.

## 5. Optional: your own web address
In Vercel > **Settings > Domains** add your domain and follow the DNS steps. Then update Supabase **Site URL** and **Redirect URLs**, and Google **Authorized JavaScript origins**, to the new address.

## 6. Free-tier things to know
- A free Supabase project **pauses after about a week without activity**. Open the project in the dashboard and press **Restore** if the site says it cannot reach the database. Visit the site a day or two before a demo or the submission deadline.
- Guest designs live only in that one browser. Signed-in designs are in your Supabase database.
- Share links only work for signed-in users' designs.

## AR on the live site
AR preview needs **HTTPS**, which Vercel, Netlify and Cloudflare provide automatically, and a phone with **Chrome (Android, ARCore)** or **Safari (iPhone)**. Nothing extra to set up, because the 3D model is built in the browser from the design.

## 7. Checklist before you share the link
- [ ] Open the live link in a private/incognito window and create an account with email + password
- [ ] Create a design, refresh the page, and check it is still there
- [ ] Press Share, open the link in another browser, check it opens read-only
- [ ] Try Google sign-in
- [ ] Open the link on a phone and walk through setup, add furniture, and use Walk inside
- [ ] On a phone, select a piece, press AR, then View in your room, and place it on your floor
- [ ] Check the Privacy page shows the right contact email (set in `src/config.js`)

## 8. If something goes wrong
| Symptom | Fix |
|---|---|
| Blank page or "Demo mode" on the live site | Environment variables missing: add both `VITE_` variables in Vercel, then **Redeploy** |
| `permission denied for table designs` | Run the grants in section 3 |
| 404 when refreshing a page | Make sure `vercel.json` / `public/_redirects` are in the repo |
| Google error `redirect_uri_mismatch` | The redirect URI in Google must be exactly your Supabase callback address |
| After Google sign-in you land on localhost | Set Supabase **Site URL** to the live address and add it under Redirect URLs |
| "Invalid login credentials" | Wrong password, or the email is not confirmed yet (turn confirmation off or confirm via email) |
| Site cannot reach the database | The free project is paused: restore it in the Supabase dashboard |
