# Nexus Academic

Nexus Academic grew out of my original [Nexus Task](legacy/nexus-task/) Kanban project. I built it to organize the classes I teach, software projects, and daily tasks in one workspace. It connects plans to completed work and lets me record evidence for an academic portfolio.

## What it does

- **Classes:** plan lessons by date and group, with learning objectives and materials; record delivery, aggregate attendance, and feedback.
- **Projects:** define goals, research questions, methods, and references; link tasks, lessons, and outcomes to a project.
- **Tasks and schedule:** manage work on a three-column Kanban board with priorities, categories, and due dates; see upcoming and overdue items in the agenda.
- **Evidence:** record results and supporting links, then generate a draft summary for a CV or academic application.
- **Personal workspace:** use a compact navigation menu, switch between Portuguese and English, and export or import a JSON backup.

The interface uses HTML, CSS, and JavaScript. A local PHP API stores projects, tasks, lessons, and evidence in MariaDB/MySQL. The browser also keeps a local copy to help recover changes when the server is unavailable.

## Run locally

1. Install Apache with PHP 8.3+ (`pdo_mysql`) and MariaDB or MySQL. The app is currently configured for a local WAMP setup on port `3307` by default.
2. Import [`schema.sql`](schema.sql) into the database server. It creates the `nexus_academic` database and tables.
3. Create a database user with `SELECT`, `INSERT`, `UPDATE`, and `DELETE` rights on `nexus_academic.*`. Configure `NEXUS_DB_HOST`, `NEXUS_DB_PORT`, `NEXUS_DB_NAME`, `NEXUS_DB_USER`, and `NEXUS_DB_PASSWORD` in the PHP server environment as needed. The development defaults are documented in [`api.php`](api.php); use a password for any new setup and keep credentials out of Git.
4. Put the repository files in your Apache document root, for example `C:\wamp64\www\nexus-academic\`, and open `http://localhost/nexus-academic/`.

The API accepts requests only from the local machine. This is a personal local application, not an online multiuser service. Hosting it publicly would require authentication and additional security work.

## Test

Run `npm install` and `npm test` with the local server running. The end-to-end test uses Microsoft Edge and **requires an empty `nexus_academic` database**. It creates test records and clears them when it passes. Do not run it against a database containing personal data.

## Project history and scope

The [original Nexus Task](legacy/nexus-task/) web Kanban and C# console prototype are retained for reference. The current application is in the repository root.

Nexus Academic is a planning and recordkeeping tool. The aggregate attendance field counts participations, not unique students, and the application has not been formally evaluated for learning outcomes. Review generated portfolio text before using it in an application.
