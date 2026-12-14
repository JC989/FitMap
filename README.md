# FITMAP

[![Contributors][contributors-shield]][contributors-url]
[![License][license-shield]][license-url]

**Free fitness. Stronger communities.**

**Live site:** https://fitmap.onrender.com (free hosting, so the first load can take about a minute)

## Outline

<p align="center">
  <a href="#about"><img src="https://img.shields.io/badge/About-447FA5?style=for-the-badge" alt="About"></a>
  <a href="#tech-stack"><img src="https://img.shields.io/badge/Tech_Stack-447FA5?style=for-the-badge" alt="Tech Stack"></a>
  <a href="#setup-instructions"><img src="https://img.shields.io/badge/Setup_Instructions-447FA5?style=for-the-badge" alt="Setup Instructions"></a>
  <a href="#run-instructions"><img src="https://img.shields.io/badge/Run_Instructions-447FA5?style=for-the-badge" alt="Run Instructions"></a>
  <a href="#team"><img src="https://img.shields.io/badge/Team-447FA5?style=for-the-badge" alt="Team"></a>
</p>

## About

<div align="justify">

FitMap helps people find free outdoor gyms and gives the cities that run them a place to manage equipment and repairs. It is a student group project for CSC 33600 (Database Systems).

- **Explore:** browse gyms on an interactive map and filter by equipment.
- **Compare:** check equipment condition, wheelchair accessibility, ratings and reviews before visiting.
- **Contribute:** sign in to leave a review or report broken equipment.
- **Ask:** use the chatbot to search for gyms in plain language.
- **Manage:** schedule and resolve repairs from the municipal dashboard and view revenue reports in the admin dashboard, with access controlled by role.

The gym locations in the sample data are approximate, and the equipment, users, reviews and bookings are fictional.

</div>

## Tech Stack

[![React][React]][React-url]
[![Vite][Vite]][Vite-url]
[![React Router][React-Router]][React-Router-url]
[![Leaflet][Leaflet]][Leaflet-url]
[![OpenStreetMap][OpenStreetMap]][OpenStreetMap-url]
[![JavaScript][JavaScript]][JavaScript-url]
[![HTML5][HTML5]][HTML5-url]
[![CSS][CSS]][CSS-url]
[![Node.js][Node.js]][Node.js-url]
[![Express][Express]][Express-url]
[![PostgreSQL][PostgreSQL]][PostgreSQL-url]
[![Supabase][Supabase]][Supabase-url]
[![Google Gemini][Google-Gemini]][Google-Gemini-url]
[![Tableau][Tableau]][Tableau-url]
[![Docker][Docker]][Docker-url]

## Setup Instructions

<div align="justify">

You need [Node.js 24](https://nodejs.org/), a PostgreSQL database that accepts SSL connections (such as [Supabase](https://supabase.com/)), and a [Gemini API key](https://aistudio.google.com/apikey) if you want to use the chatbot.

1. Clone the repository.

   ```bash
   git clone https://github.com/JC989/FitMap.git
   cd FitMap
   ```

2. Install the dependencies.

   ```bash
   (cd server && npm ci)
   (cd client && npm ci)
   ```

3. Create `server/.env` with your own values. Git ignores this file; never commit it.

   ```env
   DB_USER=your_database_user
   DB_PASSWORD=your_database_password
   DB_HOST=your_database_host
   DB_PORT=5432
   DB_DATABASE=postgres
   SESSION_SECRET=your_session_secret
   GEMINI_API_KEY=your_gemini_api_key
   ```

   Generate the session secret with `openssl rand -hex 32`.

4. Create the tables and load the sample data.

   > **Warning:** This deletes all existing FitMap data in the database. Do not run it against a shared database without checking with the team.

   ```bash
   (cd server && npm run reset)
   ```

5. Run [`data-model/fitmap_procedures.sql`](data-model/fitmap_procedures.sql) in the Supabase SQL Editor to add the triggers. Repeat this step after every reset.

The sample users cannot log in because their passwords are placeholders. Register an account through the app instead; new accounts have the `visitor` role.

## Run Instructions

### Development

Start the server and client in separate terminals, each from the repository root.

```bash
cd server
npm run dev
```

```bash
cd client
npm run dev
```

Open <http://localhost:5173>. The client forwards `/api` requests to the server on port 3000.

### Docker

The image serves the client and API together on port 3000. It uses the same `server/.env` file and database; write the values in that file without quotes.

```bash
docker build -t fitmap .
docker run --rm -p 3000:3000 --env-file server/.env -e CLIENT_ORIGIN=http://localhost:3000 -e NODE_ENV=development fitmap
```

Open <http://localhost:3000>.

### Tests

```bash
cd server
npm test
```

For roles, permissions and all environment variables, see [Authentication and Authorization](AUTHENTICATION.md).

</div>

## Team

<div align="center">

<table align="center">
  <tr>
    <td align="center" width="200">
      <img src="https://github.com/JC989.png?size=100" width="100" height="100" alt="JC989"><br>
      <strong>JC989</strong><br>
      Backend
    </td>
    <td align="center" width="200">
      <img src="https://github.com/SelinaZhu26.png?size=100" width="100" height="100" alt="Selina Zhu"><br>
      <strong>Selina Zhu</strong><br>
      Backend
    </td>
    <td align="center" width="200">
      <img src="https://github.com/zrzraz.png?size=100" width="100" height="100" alt="Zara R"><br>
      <strong>Zara R</strong><br>
      Frontend
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://github.com/JC989"><img src="https://img.shields.io/badge/GitHub-181717?style=flat&amp;logo=github&amp;logoColor=white" alt="JC989 on GitHub"></a>
    </td>
    <td align="center">
      <a href="https://github.com/SelinaZhu26"><img src="https://img.shields.io/badge/GitHub-181717?style=flat&amp;logo=github&amp;logoColor=white" alt="Selina Zhu on GitHub"></a>
    </td>
    <td align="center">
      <a href="https://github.com/zrzraz"><img src="https://img.shields.io/badge/GitHub-181717?style=flat&amp;logo=github&amp;logoColor=white" alt="Zara R on GitHub"></a>
    </td>
  </tr>
  <tr>
    <td align="center" width="200">
      <img src="https://github.com/codegauravb7.png?size=100" width="100" height="100" alt="codegauravb7"><br>
      <strong>codegauravb7</strong><br>
      Frontend
    </td>
    <td align="center" width="200">
      <img src="https://github.com/henrytrandev.png?size=100" width="100" height="100" alt="Henry Tran"><br>
      <strong>Henry Tran</strong><br>
      Database
    </td>
    <td align="center" width="200">
      <img src="https://github.com/SuperAbeih99.png?size=100" width="100" height="100" alt="SuperAbeih99"><br>
      <strong>SuperAbeih99</strong><br>
      Database
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://github.com/codegauravb7"><img src="https://img.shields.io/badge/GitHub-181717?style=flat&amp;logo=github&amp;logoColor=white" alt="codegauravb7 on GitHub"></a>
    </td>
    <td align="center">
      <a href="https://github.com/henrytrandev"><img src="https://img.shields.io/badge/GitHub-181717?style=flat&amp;logo=github&amp;logoColor=white" alt="Henry Tran on GitHub"></a>
    </td>
    <td align="center">
      <a href="https://github.com/SuperAbeih99"><img src="https://img.shields.io/badge/GitHub-181717?style=flat&amp;logo=github&amp;logoColor=white" alt="SuperAbeih99 on GitHub"></a>
    </td>
  </tr>
</table>

</div>

## License

Distributed under the MIT License. See [LICENSE](LICENSE).

[contributors-shield]: https://img.shields.io/badge/contributors-6-brightgreen?style=flat
[contributors-url]: https://github.com/JC989/FitMap/graphs/contributors
[license-shield]: https://img.shields.io/github/license/JC989/FitMap?style=flat
[license-url]: https://github.com/JC989/FitMap/blob/main/LICENSE
[release-shield]: https://img.shields.io/github/v/release/JC989/FitMap?style=flat&label=data%20release
[release-url]: https://github.com/JC989/FitMap/releases

[React]: https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB
[React-url]: https://react.dev/
[Vite]: https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white
[Vite-url]: https://vite.dev/
[React-Router]: https://img.shields.io/badge/React_Router-CA4245?style=flat&logo=reactrouter&logoColor=white
[React-Router-url]: https://reactrouter.com/
[Leaflet]: https://img.shields.io/badge/Leaflet-199900?style=flat&logo=leaflet&logoColor=white
[Leaflet-url]: https://leafletjs.com/
[OpenStreetMap]: https://img.shields.io/badge/OpenStreetMap-7EBC6F?style=flat&logo=openstreetmap&logoColor=white
[OpenStreetMap-url]: https://www.openstreetmap.org/
[JavaScript]: https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black
[JavaScript-url]: https://developer.mozilla.org/en-US/docs/Web/JavaScript
[HTML5]: https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white
[HTML5-url]: https://developer.mozilla.org/en-US/docs/Web/HTML
[CSS]: https://img.shields.io/badge/CSS-663399?style=flat&logo=css&logoColor=white
[CSS-url]: https://developer.mozilla.org/en-US/docs/Web/CSS
[Node.js]: https://img.shields.io/badge/Node.js-5FA04E?style=flat&logo=nodedotjs&logoColor=white
[Node.js-url]: https://nodejs.org/
[Express]: https://img.shields.io/badge/Express-000000?style=flat&logo=express&logoColor=white
[Express-url]: https://expressjs.com/
[PostgreSQL]: https://img.shields.io/badge/PostgreSQL-4169E1?style=flat&logo=postgresql&logoColor=white
[PostgreSQL-url]: https://www.postgresql.org/
[Supabase]: https://img.shields.io/badge/Supabase-3FCF8E?style=flat&logo=supabase&logoColor=white
[Supabase-url]: https://supabase.com/
[Google-Gemini]: https://img.shields.io/badge/Google_Gemini-8E75B2?style=flat&logo=googlegemini&logoColor=white
[Google-Gemini-url]: https://ai.google.dev/
[Tableau]: https://img.shields.io/badge/Tableau-E97627?style=flat
[Tableau-url]: https://www.tableau.com/
[Docker]: https://img.shields.io/badge/Docker-2496ED?style=flat&logo=docker&logoColor=white
[Docker-url]: https://www.docker.com/
