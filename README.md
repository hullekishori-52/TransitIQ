# 🚌 TransitIQ – Intelligent Real-Time Public Transport Tracking & Assistance System

## 📌 Project Overview

**TransitIQ** is a smart public transportation tracking and assistance system designed to improve the passenger travel experience.

The application helps passengers access bus information, track bus locations in real time, view nearby bus stops, and get estimated arrival information.

It provides dedicated interfaces for passengers, drivers, administrators, and transport authorities to support efficient public transport management.

## 🚀 Key Features

- **Live Bus Tracking:** View bus locations on an interactive map.
- **ETA Information:** Access estimated bus arrival information.
- **Passenger Dashboard:** View bus, route, and travel information.
- **Driver Dashboard:** Share bus location updates.
- **Admin Dashboard:** Manage application data and users.
- **Authority Dashboard:** Access transport-related information.
- **Nearby Bus Stops:** Find nearby stops.
- **Authentication:** User registration and login.
- **Smart Notifications:** Support timely passenger updates.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| MongoDB Atlas | Cloud database |
| Express.js | Backend framework |
| React.js | Frontend development |
| Node.js | Server-side runtime |
| Socket.IO | Real-time communication |
| Leaflet | Interactive maps |
| JavaScript | Application programming |
| Vite | Frontend development and build tool |

## 🏗️ Project Architecture

```text
TransitIQ/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── server.js
│   └── package.json
│
└── .gitignore
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/hullekishori-52/TransitIQ.git
```

### 2. Backend Setup

Open the project folder:

```bash
cd TransitIQ/server
npm install
```

Create a `.env` file inside the `server` folder using `.env.example` as a reference.

Configure the required environment variables, including:

```env
PORT=5001
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Add any other environment variables required by the backend.

Start the backend:

```bash
npm start
```

### 3. Frontend Setup

Open another terminal:

```bash
cd TransitIQ/client
npm install
```

Create a `.env` file using `client/.env.example` as a reference.

Configure:

```env
VITE_API_URL=http://localhost:5001
```

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

## 🔐 Environment Variables

For security reasons, actual `.env` files containing credentials are not included in this repository.

Create your own environment files using the provided `.env.example` files.

Never share your MongoDB credentials, JWT secrets, or API keys publicly.

## 🎯 Project Objectives

- Improve public transportation accessibility.
- Provide real-time bus location information.
- Help passengers make informed travel decisions.
- Support drivers and transport authorities.
- Reduce uncertainty while waiting for buses.

## 👩‍💻 Developer

**Kishori Hulle**

MCA Student | Aspiring Software Developer

## 📄 License

This project is available for educational and learning purposes.
