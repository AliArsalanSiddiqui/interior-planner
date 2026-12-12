# Room Planner: AR Interior Design and Furniture Planner

HCI Lab project (SEL-320). A free web app where users choose the rooms in their house, set room sizes in metric or feet/inches, and arrange furniture in an interactive 3D layout (rotate 360° horizontally and vertically), then save and share designs.

**Stack (all free):** React + Vite, Three.js (React Three Fiber + drei), Zustand, Supabase (auth + Postgres), Vercel/Netlify hosting.

## What works now

- Login / sign up (email + optional Google), or **Continue as guest** (saved in the browser)
- Dashboard: Start designing (first time) / Continue designing / My designs (Open, View only, Delete)
- House setup: pick room types and counts, then choose a **starting layout** for each room (doors and windows included, shown as 3D previews) and one **colour theme** for the house; set sizes in metres or feet/inches
- **Guided tour** on the first visit (and from the ? button), an "empty room" hint, tooltips on every icon, and popovers that close when you click outside them or press Esc
- **Room switcher** in the top toolbar (previous / next arrows, a menu of all rooms, `[` and `]` keys)
- Design page with three views: **3D view** (orbit 360° horizontally and vertically), **Top view**, and **Walk inside** (zoom in far enough and you step into the room from where you zoomed; drag empty space to look, W A S D or the wheel to walk, Esc to leave; furniture can be dragged here too and follows the cursor in the direction you drag)
- Zoom + / − / reset buttons and wheel zoom
- Furniture panel with real 3D-rendered previews, categories and search; **drag the divider to resize the panel** (the room view resizes with it) or collapse it
- 44 pieces built in code: bedroom, living, dining, kitchen, bath, study, **lighting** (floor, arc, table and desk lamps, pendant, ceiling light, chandelier, wall light), decor (rug, plant, vase, books, laptop, wall art, mirror, curtains) and openings (door, window with frame, bars and glass)
- **Drag handles on a selected piece**: round handles on the sides resize width and depth (the opposite edge stays put) and one on top resizes height. Doors and windows get width + height, hanging lights get width, rugs get width + depth
- **Quick-action bar** above the selected piece: rotate left / right, duplicate, colour, delete (same actions as the Properties panel)
- **Curtains open and close**: a button in the bar above the selected curtains (and Open / Closed in the Properties panel) slides them apart or together; closed curtains block the sunlight through the window
- Stacking: small items (TV, lamps, laptop, vase, books, plant) rest on surfaces (TV unit, tables, desk, dresser, shelves, counters)
- **Colours tab**: 13 colour themes (Sage & Cream, Sage & Terracotta, Navy & Terracotta, Warm Neutrals, Scandi Minimal, Japandi, Blush & Navy, Coastal Blue, Olive & Oatmeal, Mocha & Clay, Bold Orange & Navy, Charcoal & Sand, Forest & Brass). One click recolours walls, floor and every piece by role; apply to this room or the whole house
- Room pictures on the setup page are drawn in 3D from the app's own furniture (no stock photos, no emojis)
- **Sunlight & lamps** panel (with a small compass diagram, time-of-day presets, and "top wall faces North/East/South/West"): real openings are cut into the walls for doors and windows; a sun (time of day + which wall faces north) shines through them and casts shadows; the ceiling blocks the sun, so light only ever enters through windows and doors, a ceiling blocks all other light (sun only enters through windows), and "Lamps on" lights the lamps
- **Works on phones**: compact top bar with a More menu, bottom bar for Furniture / Colours / Edit, finger-sized handles, tap to select and drag to move
- Overlap warning (red), snap to grid, items stay inside the room, doors/windows/wall items snap to walls
- Undo / redo, autosave, thumbnails, export image, share by read-only link, "Save a copy"
- Keyboard: arrows nudge, R rotate, Delete remove, Ctrl+Z / Ctrl+Y, Ctrl+D duplicate

## AR: see a piece in your own room

Select any piece and press **AR** in the bar above it (or **See it in your room (AR)** in the Properties panel). The app builds a real-size 3D model (.glb) of that piece, in its current size, colour and state (for example open or closed curtains), and shows it in a dialog you can turn around.

- **On a phone** the **View in your room** button opens the camera: point it at the floor (or wall, for windows, mirrors, curtains, wall art and wall lights), tap to place the piece at its true size, drag to move it, twist to turn it.
- **Works in:** Chrome on Android phones that support ARCore (WebXR), and Safari on iPhone (AR Quick Look, built automatically from the same model). On a computer the dialog still shows the 3D model and explains how to open it on a phone.
- **Needs HTTPS.** AR only runs on a secure address, so test it on your deployed link (Vercel gives you HTTPS), not on a plain `http://` address on your network.
- Ceiling lights are not offered in AR. Placing a whole room in AR is not supported.
- Built with Google's `<model-viewer>` (4.1.0) and three.js' GLTFExporter. The viewer loads only when you open the AR dialog, so it does not slow down the rest of the app.

---

## 1. Install the tools (one time)

1. **Node.js 20 or newer** from https://nodejs.org (check with `node -v`)
2. **Git** from https://git-scm.com
3. **VS Code** from https://code.visualstudio.com (optional)

## 2. Run the app locally (no accounts needed)

```bash
cd interior-planner
npm install
npm run dev
```

Open the address it prints (usually http://localhost:5173). Without Supabase keys the app runs in **demo mode**: use "Continue as guest". Designs are saved in your browser only, and sharing is disabled.

## 3. Connect Supabase (login, cloud saving, sharing)

1. Create a free account at https://supabase.com and click **New project** (pick a region close to you, save the database password).
2. In the project, open **SQL Editor > New query**, paste the contents of `supabase/schema.sql`, click **Run**. This creates the `designs` table, security rules, and the share function.
3. Open **Project Settings > API**. Copy the **Project URL** and the **anon public key**.
4. In the project folder, copy `.env.example` to `.env` and fill in:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
5. Open **Authentication > Providers > Email**. For testing, turn **off** "Confirm email" so new accounts can sign in immediately.
6. Restart `npm run dev`. The login page now shows email sign in / sign up.

The anon key is safe in the browser because row-level security (in `schema.sql`) limits every user to their own designs.

### Optional: Google sign-in

1. Google Cloud Console > APIs & Services > Credentials > **Create OAuth client ID** (Web application).
2. Add the redirect URL shown in Supabase under **Authentication > Providers > Google**.
3. Paste the Client ID and Secret into that Supabase page and enable it.
4. In **Authentication > URL Configuration**, add `http://localhost:5173` and your deployed URL to the allowed redirect URLs.

## 4. Deploy for free

Full production guide (hosting options, Supabase and Google settings, checklist, troubleshooting): see **DEPLOY.md**. Short version for Vercel:

1. Push the project to GitHub (`git init`, `git add .`, `git commit -m "init"`, create a repo, `git push`). `.env` is git-ignored, which is correct.
2. At https://vercel.com, **Add New > Project**, import the repo (framework: Vite, build `npm run build`, output `dist`).
3. Under **Environment Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then deploy.
4. In Supabase **Authentication > URL Configuration**, set **Site URL** to your Vercel address and add it to the redirect URLs.

`vercel.json` (and `public/_redirects` for Netlify) make links like `/shared/...` work after a refresh. HTTPS is automatic, which the AR phase needs later.

### Room pictures

The room cards (Bedroom, Kitchen, ...) show furnished rooms drawn in 3D from the app's own furniture, so no stock photos are needed. If you want real photos instead, add files named `bedroom.jpg`, `living.jpg`, `drawing.jpg`, `kitchen.jpg`, `bathroom.jpg`, `dining.jpg`, `study.jpg` and `kids.jpg` to `public/rooms/` (about 900 x 600 px, free images from Unsplash or Pexels work). They are picked up automatically; any missing file falls back to the drawn picture.

## 5. Project structure

```
src/
  lib/        units.js (m <-> ft/in), furniture.js (catalog), layout.js (snap, overlap),
              rooms.js (room types), api.js (Supabase or local storage)
  store/      useDesign.js (design state, undo/redo)
  pages/      Login, Dashboard, HouseSetup, Designer
  components/ Scene (3D), Catalog, Inspector, Dialogs, UnitField, UnitToggle
supabase/schema.sql
```

**Add furniture:** add an entry to `CATALOG` in `src/lib/furniture.js`. Each piece is a list of boxes, cylinders and spheres positioned as fractions of its width, height and depth, so resizing stays accurate. Free `.glb` models (Kenney, Quaternius, Poly Pizza) can be loaded later with drei's `useGLTF`.

**Units:** everything is stored in meters. `units.js` converts for display only, so switching units never changes a design.

## 6. For the HCI report (methodology marks)

Document these with screenshots as you go:

1. **User research:** Google Forms survey (15 to 20 people): how they plan furniture, which units, what frustrates them. Add 3 to 5 short interviews and 2 personas.
2. **Requirements:** functional and non-functional list, user stories, task analysis (for example "add a bed to the bedroom").
3. **Wireframes:** low-fidelity sketches, then Figma (free), and the user flow Login > Dashboard > Setup > Design > Share.
4. **Prototype:** this app. Note design decisions that came from the research.
5. **Heuristic evaluation:** go through Nielsen's 10 heuristics, list problems with severity.
6. **User testing:** 5 to 8 people, 4 to 5 tasks (create a house with 2 bedrooms, place and resize a bed, save, share), record time and errors.
7. **SUS questionnaire** after testing, then list the changes you made from the results.
8. **Accessibility:** labeled controls, keyboard shortcuts, color contrast, mobile layout.

## Why furniture surfaces glitched (and the fix)

Several parts of one piece shared exactly the same flat surface (for example a sofa arm and the sofa base on the same side). When two faces sit on the same plane the graphics card cannot decide which one is in front, so it picks one per pixel and the result is a wavy or striped edge. It changes as items move because the choice depends on the exact position, which is why a still scene looked fine. Fix in `src/components/Scene.jsx`: each part of a piece gets a slightly different depth offset (`polygonOffset`), so later parts always win. The earlier shadow settings (bias, 2048 shadow map, fitted shadow camera) stay in as well.

## Logo and contact email

The browser-tab icon is `public/favicon.svg` (with PNG/ICO versions and a web manifest for phones' home screens). To change the contact email shown on the Privacy and Terms pages, edit `src/config.js`.

## Troubleshooting

- **`permission denied for table designs` after signing in:** Supabase no longer exposes new tables automatically. Run `supabase/fix-permission-denied.sql` once in the SQL Editor.
- **Google shows `xxxx.supabase.co` instead of the app name:** see DEPLOY.md section 4.

- **`npm install` fails with ECONNRESET / EPERM (Windows):** close VS Code and any running dev server, delete the `node_modules` folder (and `package-lock.json` if present), run `npm cache verify`, then `npm install --no-audit --no-fund` again. If it still drops, run `npm config set fetch-retries 5` and `npm config set fetch-retry-mintimeout 20000`, turn off any VPN, try a phone hotspot, and add the project folder to your antivirus exclusions.
- **`EBADENGINE` warnings:** these are only warnings and do not stop the app from running.

- **Blank page / env errors:** the `.env` file must be in the project root, and the dev server restarted after editing it.
- **"relation designs does not exist":** run `supabase/schema.sql` in the SQL Editor.
- **Sign-up works but sign-in fails:** email confirmation is on; confirm the email or turn it off (step 3.5).
- **Share link says not found:** sharing only works for cloud accounts, and the owner must not have clicked "Stop sharing".
- **3D view is black or slow:** enable hardware acceleration in the browser and update graphics drivers.
