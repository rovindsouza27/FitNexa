# FitCore – Multi-Gym Management Platform

A multi-tenant SaaS gym management platform built with **Expo (React Native + TypeScript)**, **NestJS (TypeScript)**, and **PostgreSQL (Prisma ORM)**.

## Project Structure

```text
FitNexa/
├── mobile/              # Expo Router mobile app (Android & iOS)
├── api/                 # NestJS REST API backend
├── docs/                # Architecture & project progress documentation
├── docker-compose.yml   # Local PostgreSQL database service
├── .env.example         # Root environment variable template
└── README.md
```

## Prerequisites

- Node.js v20+ (tested on v24.21.0)
- npm v10+
- Docker & Docker Compose

## Local Setup

### 1. Start PostgreSQL

Copy `.env.example` to `.env` (or use defaults) and start the database:

```bash
cp .env.example .env
docker compose up -d
```

### 2. Backend (`api/`)

```bash
cd api
npm install
npm run start:dev
```

### 3. Mobile (`mobile/`)

```bash
cd mobile
npm install
npx expo start
```

