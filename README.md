# Swiggy Campus: Food for Thought 2.0 prototype

**Swiggy Campus** is a fifth section in the Swiggy app, after Food, Instamart, Dineout and Scenes. It's for verified college students. The core idea: **a wing orders together as one cart that fits everyone's budget and diet, and each person pays Swiggy their own share.** Around that sit Hostel Hours (late-night and pocket-money picks), brand-funded student deals, live Dineout tables for the next squad night, and a Campus Cup that builds on Swiggy's existing Campus Streaks.

Two ways to run it:

| | On your laptop (`npm run dev`) | Hosted on Vercel |
|---|---|---|
| Swiggy data | **Live** from the Swiggy MCP (Food, Dineout, Scenes), with your Swiggy login | **Live**, read-only (restaurants, menus, Dineout slots, events) using Swiggy tokens stored in Vercel; saved data from `server/snapshots` if they're missing or expired |
| Use it for | Recording the demo video | Sharing a link with teammates or judges |

Older note, no longer true: the hosted copy couldn't use the live Swiggy MCP: Vercel can't keep a Swiggy login or a local `mcp-remote` process running, and a public link must never act on your personal Swiggy account. So it runs on saved data, and the presenter panel shows "saved data".

> **Competition rule:** material submitted for Food for Thought must not be published or shared on a public platform without Swiggy's approval. Keep the GitHub repository **private**, and set **Vercel Deployment Protection to All Deployments** so only people you give access to can open the link.

---

## First run (about 5 minutes)

1. Open **Terminal** (Cmd + Space, type `Terminal`, press Enter).
2. Go to the project folder (wherever you unzipped or cloned it), for example:
   ```
   cd ~/Desktop/swiggy-campus-prototype
   ```
3. Install, one time only (takes 1–2 minutes):
   ```
   npm install
   ```
4. Start it:
   ```
   npm run dev
   ```
5. **Swiggy login: three browser tabs, one after another** (Food, Dineout, Scenes). Each asks for your phone number and OTP. Only on the first run.
6. Once Terminal says `ready`, the app opens at **http://localhost:5173**.

Keep Terminal open while you use the app. To stop it, click Terminal and press **Ctrl + C**.

**Every run after that:** `cd` into the folder, then `npm run dev`.

**No internet, or Swiggy down while recording?** Run `npm run server -- --offline` in one Terminal tab and `npm run app` in another. The app uses the last saved Swiggy answers.

---

## Recording the video

- The phone is a regular iPhone size and shrinks to fit your screen. Use full screen (Ctrl + Cmd + F).
- The **presenter panel** on the right is for you; crop it out. For every screen it shows **Why this screen exists**: what it does for the student, what it earns Swiggy, and which data is live.
- **Reset** starts over. **Campus login → Skip** jumps past verification. **Demo path** jumps between steps.

## How the prototype is built

- **Food, Instamart, Dineout and Scenes are static screens** taken from the real Swiggy app (in `public/swiggy/`). They show Campus sitting inside the real app; tapping them does nothing.
- **Campus is the working prototype.** It uses Swiggy's own structure (same header, folder tabs, search bar with a side button, icon sub-tabs, hero tiles, "Powered by" row, segmented control, big image cards, its own bottom bar) with its own identity. Swiggy Orange is the section colour, the way Food is green and Instamart is maroon. White cards and soft shadows follow Swiggy's app; the campus pop comes from a few signature touches: bold display headlines, a butter-yellow highlight, sticker-style tiles and badges, a light halftone texture and small animations.

## The demo path (about 4 minutes)

0. **The app opens on Food**, like Swiggy. The tabs: Food, Instamart, Dineout, Scenes and the new **Campus**.
1. **Tap Campus** → what Campus does → location permission → pick SPJIMR → **Continue with Swiggy Student Rewards** (or the college email; demo code 246810). Picked the wrong campus? The **‹** at the top goes back.
2. **Campus home**: search, the sub-tabs (All, Night Owl, Under ₹150, Squad Packs, Deals, Trending), the **Split the bill**, deal and late-night tiles, the brands that power the deals, then Trending on campus. **Wrapped** (top right) plays the month on campus as stories.
3. **Squad order with a split bill:** tap the **₹150 OFF** tile or a deal → *Use with a squad* → **Wing B** (or the **SQUAD** button next to search) → everyone's picks → the **Decider** builds one cart from live menus → **Basket** with the live bill split to the paisa → lock → **Pay your share** on the payment page → **cover Arjun silently** → order placed: who paid what, and live tracking for each delivery.
4. **Solo order:** tap any dish → ADD → View cart → **Proceed to pay** → payment page → tracking until the rider reaches the gate.
5. **Dine out:** **Hangouts** → a live Dineout restaurant → pick a time → **Ask Wing B** → replies come in → **Book table** → at the table, **pay the bill**: the Dineout offer applies and the bill splits equally or by what each person had → everyone pays their own share.
6. **Cup**: three views (My squads, Squads at SPJIMR, Campus vs campus). Wing B moves up after the order. "How I show up on boards" sits right under the prize card.

## Why each part exists

| Part | For the student | For Swiggy |
|---|---|---|
| Campus tab in the home switcher | No new app to install | Discovered where every student order already starts |
| Student Rewards verification | Student prices stay with real students | A verified audience that brands pay to reach |
| Hostel Hours | "What's open at 1 am that I can afford?" | Off-peak orders (11 pm–2 am) |
| Student deals (sponsored) | Cheaper squad nights | Brand-funded discounts = ad revenue; 5+ person minimum lifts order value |
| Decider | One cart, every budget and diet, no arguing | Group-cart completion, order value |
| Split the bill (delivery and Dineout) | Nobody fronts ₹1,500 and chases friends | Completion rate; every payer is an active account; Swiggy never holds group money |
| One delivery for the squad | Same ETA for everyone | Lower delivery cost per rupee of order, which funds deals |
| Events near campus (Scenes) | Gigs and shows nearby to plan with the squad | Scenes ticket discovery from a daily-use tab |
| Hangouts (Dineout) | Plan, book and split the next squad night in one place | Dineout bookings and bill payments on Swiggy; restaurants fill 3–7 pm slots |
| Campus Wrapped | A shareable story of the month on campus | Free reach on Instagram; brings students back at month end |
| Campus Cup | Bragging rights, a squad prize | Order frequency; builds on Campus Streaks; score counts people joining, never money |

## What's live and what's simulated

**Live from Swiggy MCP:** restaurants, dishes, menus, prices, ratings, delivery times and photos (`search_restaurants`, `search_menu`, `get_restaurant_menu`); real bills with the best coupon (`update_food_cart`, `fetch_food_coupons`, `apply_food_coupon`, `get_food_cart`), payment methods (`get_payment_options`); Dineout restaurants and slots (`search_restaurants_dineout`, `get_available_slots`); events near campus from Scenes (`discover_events`, read-only). Instamart is not connected.

**Static:** the Food, Instamart, Dineout and Scenes screens.

**Simulated (all in `src/campus-data.json`):** verification, squads and members, picks, the payment page and payments, squad replies, table booking, brand deals (FizzUp, BrewBox, CrunchCo are made-up brands), late-night hours, order counts, Campus Cup, streak and Wrapped numbers, order tracking.

**No real order** is ever placed: `place_food_order`, `checkout` and `book_table` are never called.

## Safety

`server/config.js` lists the only Swiggy tools the app may call; ordering, checkout, booking and payments are not on it. The app **uses your real Swiggy cart** for a few seconds while pricing, then empties it, so keep your Swiggy cart empty while demoing.

## Editing

- Everything simulated: `src/campus-data.json` (keep it valid JSON).
- Delivery address: `server/config.js`.
- Decider: `src/lib/decider.js`. Split math: `src/lib/split.js`. `npm test` checks both.

## Troubleshooting

- **Presenter panel shows Swiggy "not connected" (red dot, e.g. "MCP error -32000: Connection closed"):** the app keeps working on saved Swiggy data. Press **Reconnect to Swiggy** in the panel and finish the Swiggy login in the browser tab that opens. Still red? Press Ctrl + C in Terminal, then run `npm run fresh-login`: it clears the old Swiggy login and asks for your phone number and OTP again.
- **Presenter panel says "paused · saved data" (Swiggy error 429, too many requests):** Swiggy limits how many requests one account can send in a short time. The app stops asking, keeps working on saved Swiggy data, and reconnects by itself after 2, then 5, then 10 minutes. Don't restart the app or run `fresh-login` while it's paused: each new attempt resets Swiggy's limit. Answers are reused for 10 minutes, so browsing back and forth doesn't count against the limit.
- **Login timed out:** Ctrl + C, then `npm run dev` again.
- **A bill shows an estimate:** Swiggy didn't answer for that restaurant, or a dish needs a size choice.
- **A menu won't load:** the restaurant may have closed; pick another.
- **Port in use:** another copy is running; close the other Terminal window. `npm run dev` also stops leftover Swiggy connections from earlier runs.


---

## Put it on GitHub (private)

1. On github.com, click **New repository**. Name it `swiggy-campus-prototype`, choose **Private**, and don't add a README (this folder has one). Click **Create repository**.
2. The easiest way without Terminal: on the new repository page, click **uploading an existing file**, then drag in **everything inside** this folder (not the folder itself). Don't upload `node_modules` or `dist` if you have them; they're rebuilt automatically. Click **Commit changes**.
3. Or with Terminal, from inside this folder:
   ```
   git init
   git add .
   git commit -m "Swiggy Campus prototype"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/swiggy-campus-prototype.git
   git push -u origin main
   ```

## Host it on Vercel

1. On vercel.com, sign in with GitHub, click **Add New → Project**, and import `swiggy-campus-prototype`. Vercel may ask for access to private repositories; allow it for this one.
2. Leave the settings as they are: `vercel.json` already sets the framework (Vite), the build command (`npm run build`), the output folder (`dist`) and the `/api` function. You don't need any environment variables.
3. Click **Deploy**. In about a minute you get a link.
4. **Lock it straight away:** go to **Settings → Deployment Protection**, turn on **Vercel Authentication** and set it to **All Deployments**, then save. The default ("Standard Protection") leaves the main `…vercel.app` link open to anyone; "All Deployments" protects that link too and is free on every plan. Visitors then have to sign in with a Vercel account you've given access to.
5. Check it: open the main link in a private (incognito) window. You should see a Vercel login screen, not the app.

**How it works on Vercel:** the app is a static Vite build. Every `/api/...` request goes to `api/index.js`, a serverless function that runs the same Express routes as the local server in saved-data mode. The saved Swiggy answers in `server/snapshots` are bundled with it (`includeFiles` in `vercel.json`). Each push to `main` redeploys automatically.

**Refreshing the saved data:** run the app locally with `npm run dev` and click through the demo while Swiggy is live. New answers are saved into `server/snapshots`. Commit those files and push; Vercel redeploys with the fresh data.

## Project layout

```
api/index.js          Vercel function: the Express API in saved-data mode
server/index.js       Express API; live Swiggy MCP when run locally
server/config.js      Swiggy MCP servers, campus, saved address, allowed tools
server/parsers.js     Turns Swiggy MCP responses into app data
server/snapshots/     Saved Swiggy answers (used offline and on Vercel)
src/                  React app (Vite)
public/swiggy/        Static Swiggy tab screenshots and icons
tests/                npm test: split maths, parsers, Decider
vercel.json           Vercel build, function and /api routing
```
