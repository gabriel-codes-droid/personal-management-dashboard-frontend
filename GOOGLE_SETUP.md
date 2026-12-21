# Google setup

The code is ready. These are the steps that need your Google account.

## 1. Search Console (so people can find the site)

1. Open <https://search.google.com/search-console> and add a property. Choose **URL prefix** and enter `https://personal-management-dash-9b45a.web.app/`.
2. Pick the **HTML tag** method. Google shows `<meta name="google-site-verification" content="abc123..." />`.
3. Put only the `content` value in `.env`:
   ```
   VITE_GOOGLE_SITE_VERIFICATION=abc123...
   ```
   The token is public by design (it ends up in the page source), so committing it is fine.
4. Deploy, then press **Verify**. Keep the value in place afterwards.
5. Go to **Sitemaps** and submit `sitemap.xml`.
6. In **URL inspection**, enter the home page address and choose **Request indexing**.

Indexing can take days or weeks, and being indexed does not guarantee a high ranking. Links from other sites help.

## 2. Analytics (visits and clicks)

Analytics uses the Firebase project's existing measurement ID (`VITE_FIREBASE_MEASUREMENT_ID`).

1. Open <https://analytics.google.com> and choose the property linked to the Firebase project. If there is none, enable it in Firebase console > Project settings > Integrations > Google Analytics.
2. Admin > Data streams > your web stream: keep **Enhanced measurement** on, including "Page changes based on browser history events". That is what counts moves between pages inside the app.
3. Admin > Custom definitions > create two **event-scoped** dimensions: `cta_name` and `entry_type`. Without them the clicks are counted but you cannot see which button it was.
4. Once events have come in, mark `sign_up` as a **key event** in Admin > Events.
5. Admin > Product links > link **Search Console** to see search terms in Analytics.

### What is recorded

| Event | When | Detail |
|---|---|---|
| `page_view` | every page, automatic | page address |
| `cta_click` | a button or link with `data-track` | `cta_name`, e.g. `hero_signup`, `nav_finance` |
| `sign_up`, `login` | after it succeeds | method |
| `add_transaction` | entry saved | `entry_type`: income or expense |
| `add_meal` | entry saved | `entry_type`: lookup, manual or dish |
| `add_activity`, `add_savings_goal` | entry saved | none |

Amounts, descriptions, meal names, emails and usernames are never sent. Keep it that way: Google's terms forbid sending personal data.

To track another button, add `data-track="some_name"` to it.

### Testing

Local development sends nothing. To test locally, run `localStorage.setItem('enable_analytics', '1')` in the browser console, reload, and watch **Realtime** in Analytics.

### Consent

Visitors in a European time zone are asked first. Everyone else is tracked by default and can switch it off on `/privacy`. This is a sensible default, not legal advice; the rule is at the top of `src/tracking.ts`.

## If you move to your own domain

Replace `personal-management-dash-9b45a.web.app` in `index.html`, `src/PageMeta.tsx`, `public/robots.txt` and `public/sitemap.xml`, then add the new domain in Search Console.
