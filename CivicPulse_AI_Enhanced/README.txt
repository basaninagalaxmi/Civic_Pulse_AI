CIVICPULSE AI - ENHANCED UI BUILD

WHAT'S NEW
- Responsive, modern dashboard styling for desktop and mobile.
- Cleaner report, tracking, submission confirmation and admin pages.
- Complaint description starter suggestions for potholes, garbage, streetlights and water leakage. These are editable examples, not AI-generated facts.
- Reporting tips that explain how to provide a useful location, photo and tracking ID.
- Existing GPS capture, Google Maps links, Gemini text/photo analysis, duplicate grouping, tracking timer and bilingual chatbot are retained.

SETUP (WINDOWS / POWERSHELL)
1. Install Python 3.11 or newer.
2. Open this project folder in VS Code.
3. Create and activate a virtual environment:
   py -m venv venv
   .\venv\Scripts\Activate.ps1
4. Install dependencies:
   python -m pip install --upgrade pip
   pip install -r requirements.txt
5. Copy .env.example to .env and add your Gemini API key:
   GEMINI_API_KEY=your_real_key
   Get a key from https://aistudio.google.com/api-keys
6. Run:
   python app.py
7. Open http://127.0.0.1:5000

PROJECT STRUCTURE
app.py                 Flask backend, Gemini AI, SQLite and routes
templates/             Jinja HTML pages
static/style.css       Responsive UI styles
static/chatbot.js      Bilingual chatbot browser logic

DEMO FLOW
- Submit a complaint using a suggestion chip or your own description.
- Optionally upload a JPG, PNG or WEBP photo (maximum 8 MB) or capture GPS.
- Save the CP-xxxxx tracking ID.
- Open Track and enter the ID to see the raised time and elapsed timer.
- Open /admin to change status. The tracking page receives in-app notifications.
- From tracking, use the re-report link to prefill the same location and GPS coordinates.

IMPORTANT LIMITATIONS
- Google Maps is opened using a normal Maps URL. This is a Maps link, not a Google Maps API integration or embedded interactive map.
- GPS is optional and requires browser permission; HTTPS or localhost is normally required.
- Gemini output is a suggestion and may be incorrect. Human review is required.
- Duplicate detection requires the same category and exact location text (case-insensitive), then TF-IDF cosine similarity >= 0.32.
- The chatbot is guidance-only and cannot access complaint records or submit/update reports.
- Notifications are in-app only, not SMS, WhatsApp or email.
- The admin page has no authentication in this demo. Do not expose it publicly with real citizen data. Add authentication, authorisation, CSRF protection and audit logging before production use.
- Photos are analysed in memory and are not saved by this demo.


LATEST UPDATE - INTERACTIVE MAP, NEARBY DEPARTMENTS & RE-COMPLAINTS
------------------------------------------------------------------
- The report form now contains an interactive OpenStreetMap map. Citizens can
  tap to place or move the complaint pin, drag the marker, or use browser GPS.
- Reverse geocoding may suggest a nearby address after a map tap. The citizen
  should review the location text before submitting.
- The tracking page displays the saved complaint pin and searches for nearby
  mapped government/civic facilities within approximately 5 km. It also gives
  a Google Maps search link for the suggested responsible team (based on the
  complaint category). Nearby place data is community-maintained and is not an
  official or guaranteed department directory.
- If an issue is still not resolved, the citizen can submit a re-complaint from
  the tracking page. The follow-up is linked to the same issue, increases its
  report count, records the follow-up note, and creates a new CP tracking ID.
  Re-complaints are disabled after an issue is marked Resolved.
- Admin dashboard now shows status totals, total reports, re-complaint count,
  department workload, severity, report volume, GPS links and an action queue.

MAP / NETWORK NOTES
-------------------
Leaflet and map tiles load from unpkg.com and OpenStreetMap. Nearby facilities
are queried from the public Overpass API and address suggestions use Nominatim.
These features need an internet connection. Public map services can rate-limit
requests or be temporarily unavailable. For a production deployment, follow
OpenStreetMap tile/Nominatim/Overpass usage policies or use a contracted map
provider. The app does not require a Google Maps API key; Google Maps is only
opened as an optional directions/search link.
