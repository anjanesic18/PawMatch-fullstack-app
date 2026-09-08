# 🐾 PawMatch

**Fullstack pet-matching web application built with Next.js, PostgreSQL, Drizzle ORM, Docker and interactive maps.**

PawMatch helps pet owners discover, connect with, and arrange playdates or walks with other pet owners nearby. Think of it as a "dating app" experience, but for finding the perfect walking buddy for your dog or cat — browse nearby pets on an interactive map or in a swipe-style feed, match when interest is mutual, and chat to plan a meetup.

---

## ✨ Features

- **Authentication** — email/password registration and login, JWT-based sessions stored in httpOnly cookies
- **Pet profiles** — create and edit a profile for your pet (name, breed/type, age, gender, city, bio, interests, photos)
- **Discover feed** — swipe through nearby pets (Like / Pass) to find potential matches
- **Interactive map** — see pets in your area on a live map (Leaflet + OpenStreetMap), with current weather for your location (Open-Meteo API)
- **Matching system** — a match is created automatically when two pets like each other
- **Chat** — message other users you've matched with, view conversation history
- **User settings** — edit account/profile info, view Terms & Conditions, delete account
- **Admin panel** — moderate users and content, manage accounts, view basic usage stats
- **Role-based access control (RBAC)** — separate permissions for guests, regular users, and admins
- **API documentation** — interactive Swagger UI (OpenAPI 3.0) for exploring and testing all endpoints

## 🛠️ Tech Stack

**Frontend**
- [Next.js](https://nextjs.org/) (App Router) + React
- TypeScript
- Tailwind CSS
- Leaflet / react-leaflet for maps

**Backend**
- Next.js API Routes (Node.js runtime)
- TypeScript
- JWT authentication (httpOnly cookies)

**Database**
- PostgreSQL
- Drizzle ORM (schema, migrations, type-safe queries)

**DevOps & Tooling**
- Docker & Docker Compose (local dev environment for app + database)
- Swagger UI / OpenAPI 3.0 for API documentation

**External APIs**
- [Open-Meteo](https://open-meteo.com/) — current weather by coordinates
- OpenStreetMap Tile Service — map rendering

## 🏗️ Architecture

PawMatch follows a layered web architecture:

```
Client (React / Next.js, mobile-first responsive UI)
        │  HTTPS (REST / JSON)
        ▼
REST API (Next.js API routes)
        │
        ├── SQL via Drizzle ORM ──► PostgreSQL (users, pets, swipes, matches, messages)
        │
        └── HTTPS ──► External APIs (Open-Meteo, OpenStreetMap)
```

The frontend never talks to the database directly — all data access goes through the backend's API routes, which handle authentication, authorization, validation, and business logic (matching, chat, moderation).

**Core data model:** `User` → owns → `Pet` → has → `PetImage`(s); pets interact through `Swipe` (like/pass), which produces a `Match` when mutual, enabling `Message`s between the matched users.

## 🔒 Security

- **SQL Injection** — prevented via Drizzle ORM's parameterized queries (no raw string concatenation)
- **XSS** — React/Next.js escapes rendered content by default; no raw HTML injection from user input
- **IDOR protection** — every sensitive API route verifies the authenticated user's identity (`requireAuth()`) before returning or modifying data, so users can't access another user's resources by guessing IDs
- **Authorization** — `requireAdmin()` enforces role checks for admin-only routes
- **CORS** — restricted to configured origins

## 🚀 Getting Started

### Prerequisites
- [Docker](https://www.docker.com/) and Docker Compose

### Run locally

```bash
git clone https://github.com/elabdevelopment/internet-tehnologije-2025-pawmatchaplikacija_2022_0411.git
cd internet-tehnologije-2025-pawmatchaplikacija_2022_0411

docker compose up --build
```

The app will be available at **http://localhost:3000**, and the PostgreSQL database runs inside the Compose network with a persisted volume.

To stop and remove the containers:
```bash
docker compose down
```

### API Documentation

Once running, interactive API docs (Swagger UI) are available at:
```
http://localhost:3000/api-docs
```

## 📱 Screens

| Onboarding | Discover (Map) | Matches & Chat |
|---|---|---|
| Login / Register | Swipe feed + live map with nearby pets | Match list, chat, message history |

<img width="572" height="812" alt="Login_screen" src="https://github.com/user-attachments/assets/0d1855d7-d7a3-4490-968d-259647910017" />
<img width="534" height="863" alt="Chat screen for messaging a matched user" src="https://github.com/user-attachments/assets/358714bc-734d-4e29-8ea3-5b4d79263cc0" />
<img width="561" height="870" alt="Discover screen showing nearby pets on an interactive map" src="https://github.com/user-attachments/assets/de0133bd-bc5c-4ed2-be4c-59b7f88972cd" />
<img width="542" height="859" alt="Matches screen listing mutual pet matches" src="https://github.com/user-attachments/assets/9f4fae61-862d-44ae-b51d-5bc86debe37a" />


## 📌 About the Project

The application was developed as part of university coursework — from the initial idea and Figma prototype, through database design, to full implementation of both the frontend and backend (Next.js, PostgreSQL, Drizzle ORM, authentication, matching logic, chat, admin panel, Docker setup, and API documentation).

## 📄 License

This project was developed for educational purposes as part of university coursework.
