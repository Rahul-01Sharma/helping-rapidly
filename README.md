# RapidHelp Admin

A web-based admin panel for managing an on-demand home services business, built with Angular. Developed by a team at Glided Matrix, where I worked as an intern.

## Features

- **Bookings and dispatch:** manage bookings and worker assignment
- **People:** customers, workers, employees, onboarding, verification and roles
- **Services:** categories, types, pricing, offers and map-based service zones
- **Operations:** inventory, suppliers, warehouses, support tickets, complaints and chat
- **Finance and reports:** payments, refunds, payroll, dashboards and analytics screens

Some modules depend on API endpoints that may not be available yet.

## Tech Stack

- Angular 21 and TypeScript
- Angular Material and Tailwind CSS
- RxJS and SignalR
- Leaflet (maps) and ApexCharts (charts)

## Getting Started

You need Node.js (a version supported by Angular 21), npm and access to the backend API.

```bash
git clone https://github.com/Rahul-01Sharma/helping-rapidly.git
cd helping-rapidly
npm install
# set apiUrl in src/environments/ to your backend
npm start
```

Open http://localhost:4200 in your browser.

## Scripts

| Command | Purpose |
|---|---|
| `npm start` | Run the development server |
| `npm run build` | Create a production build in `dist/` |
| `npm test` | Run unit tests with Vitest |

## Project Structure

```
src/app/
├── core/       # API, authentication, permissions, state
├── modules/    # Feature modules
├── shared/     # Reusable components, dialogs, utilities
├── layouts/    # Page layouts
└── guards/     # Route guards
```

## My Contribution

- _Add the features or screens you worked on_
