# School management: web app

The web app for students, parents, teachers, principals and the school office. It talks to the backend
(`schoolmanagementsystem`, one jar file) over `/api`. Nothing in it belongs to one school: the school's name, logo,
colours, academic year, grades, fees, working days and all other rules come from the backend, where the school's admin
sets them under **Settings**.

Languages: English, Hindi and Urdu.

## Run it on your computer

Needs Node.js 20 and a running backend (port 9090 by default).

```bash
npm ci
npm start          # http://localhost:3000
```

The first time you open it with an empty database, the app asks for the school and the first administrator. There are no
ready-made accounts or passwords.

## Install it for a school

```bash
npm ci
npm run build      # makes the folder build/
```

Put `build/` on any web server that sends unknown addresses to `index.html`, for example
`npx serve -s build -l 4001`, or use the container: `BACKEND_URL=http://your-backend:9090 docker compose up -d`.

### https on your own domain

On an Ubuntu server where the frontend and the backend already run, point the domain's DNS to the server and run once:

```bash
sudo bash https-setup.sh school.example.com you@example.com
```

It installs nginx with a free Let's Encrypt certificate that renews itself, and passes `/api` on to the backend. It stops
without changing anything when another program uses port 80 or 443.

### Where the backend is

The first of these that is set is used:

1. `apiUrl` in `build/config.js`. It can be changed on the server at any time, without a new build.
2. `REACT_APP_API_URL` when building, for example `https://api.example.org/api`.
3. Nothing set: `/api` on the same address, or port 9090 of the same server when the site itself runs on its own port.

## Jenkins

Merging into `develop` builds and deploys. Other branches are built, not deployed. Optional variables in Jenkins:

| Name | Meaning |
| --- | --- |
| `SMS_API_URL` | Address of the backend, if it is not on port 9090 of the same server |
| `SMS_NOTIFY_EMAIL` | Who gets the build e-mails; empty means Jenkins' own default recipients |

A `config.js` placed in the deploy folder (`/var/www/school-frontend/config.js`) is kept on every deploy.

## Translations

Texts are written in English in the code as `t('English text')`. Hindi and Urdu are in `src/i18n/byEnglishText.ts`; a text
without a translation is shown in English.
