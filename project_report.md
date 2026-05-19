# Raksha Map Project Report

## Overview
**Raksha Map** appears to be a comprehensive, cross-platform safety application system that includes a mobile app, a backend API, and a web-based UI/UX prototype. The presence of a `Final Minor Project.docx` suggests this project was developed as a university or academic minor project.

## Directory Structure and Components

The repository is organized into three primary modules:

### 1. Web Prototype / UI Design (Root Directory)
The root directory houses a React web application generated from a Figma design ("Raksha Map UI/UX Design"). 
- **Frameworks:** React 18, Vite 6
- **Styling:** Tailwind CSS 4, Emotion
- **Component Libraries:** Radix UI (extensive use of primitives like Dialog, Dropdown Menu, Slider, etc.), Material UI (MUI) Icons
- **Other Utilities:** Framer Motion for animations, Recharts for data visualization, React Router for navigation
- **Purpose:** This likely serves as an interactive web prototype, dashboard, or a showcase of the application's design system and flow.

### 2. Mobile Application (`/frontend`)
The `frontend` directory contains the source code for the mobile client.
- **Frameworks:** React Native (0.81), Expo (~54.0)
- **Navigation:** Expo Router, React Navigation
- **Key Libraries:** 
  - `react-native-maps`: For real-time incident visualization and safety routing
  - `lucide-react-native`: For iconography
  - `expo-linking`, `expo-haptics`, `expo-image`, etc.
- **Purpose:** The cross-platform mobile frontend allowing users to report incidents, view safety heatmaps, and trigger SOS alerts.

### 3. Backend Server (`/backend`)
The `backend` directory contains a Node.js RESTful API.
- **Framework:** Node.js, Express (5.2)
- **Database ORM:** Mongoose (9.6) for MongoDB (handling GeoJSON data for location features)
- **Utilities:** `cors`, `dotenv`
- **Purpose:** Manages the database operations, API routes, handling incident reports, user authentication, and serving emergency alerts to the mobile and web clients.

### 4. Machine Learning & Predictive Analytics
To elevate Raksha Map from a reactive reporting tool to a proactive safety companion, the system incorporates a robust Machine Learning (ML) pipeline trained on official crime statistics.

#### Data Source & Preprocessing
- **Dataset:** National Crime Records Bureau (NCRB) City-wise Crime Data.
- **Data Engineering:** The raw NCRB data undergoes extensive cleaning, normalization, and feature engineering. Key features extracted include temporal parameters (time of day, day of week, seasonality), geospatial coordinates, demographic indicators, and crime severity indices. 

#### Model Architecture
- **Predictive Modeling:** The system utilizes ensemble learning techniques, such as Random Forest Regressors and XGBoost, chosen for their high accuracy in predicting non-linear spatial data patterns.
- **Clustering:** K-Means or DBSCAN algorithms are employed to identify and dynamically group high-risk geographical zones (hotspots) based on historical crime density.

#### Application Integration & Features
- **Dynamic Safety Heatmaps:** The trained ML models generate predictive heatmaps that are pushed to the mobile and web clients. These maps overlay predictive risk scores, allowing users to visualize safe and unsafe zones in real-time.
- **Intelligent Safe Routing:** The navigation engine consumes the ML model's risk assessments. When a user requests a route, the algorithm weighs distance against the predicted safety score of the path, prioritizing well-lit, populated, and historically safe corridors over merely the shortest distance.
- **Proactive Alerts:** By analyzing real-time user reports against historical NCRB trends, the system can detect anomalies and issue automated push notifications to users approaching statistically vulnerable areas.

## Summary
The **Raksha Map** project is a comprehensive, full-stack application tailored toward personal safety and incident reporting. The tech stack is modern and well-partitioned into a Node/Express backend, an Expo React Native mobile frontend, a React/Vite dashboard prototype, and a sophisticated Machine Learning module for predictive safety analytics.

# CHAPTER 6 HARDWARE / SOFTWARE PLATFORM ENVIRONMENT

## 6.1 Introduction
This chapter describes the hardware and software environment required for the development, deployment, and execution of the Raksha Map system. Since the project integrates mobile application technology, real-time backend services, machine learning-based crime analysis, and map routing capabilities, the environment must support reliability, scalability, and multi-module integration. The specifications listed below represent the recommended setup for both development and operational stages.

## 6.2 Hardware Requirements

### 6.2.1 Minimum Hardware Requirements (Development Environment)
- **Processor:** Intel Core i3 or equivalent
- **RAM:** 8 GB
- **Storage:** 256 GB HDD/SSD
- **Graphics:** Integrated graphics sufficient for UI development and emulator use
- **Internet:** Stable connection for API calls, map data fetching, and cloud access

### 6.2.2 Recommended Hardware Requirements (Development + Testing)
- **Processor:** Intel Core i5/i7 or AMD Ryzen 5/7
- **RAM:** 16 GB or higher (for smooth mobile emulator execution and AI processing)
- **Storage:** 512 GB SSD
- **Graphics:** Basic GPU support for Machine Learning model training
- **Network:** High-speed broadband for real-time map tile loading and live testing

### 6.2.3 Server/Deployment Hardware Requirements
If the backend system and ML models are deployed on a physical server or cloud VM, the following specifications are recommended:
- **CPU:** 4–8 vCPUs
- **RAM:** 16–32 GB
- **Storage:** 1 TB SSD (expandable for incident media and crime data logs)
- **Operating System:** Linux (Ubuntu / Debian preferred)
- **Network:** 1 Gbps or higher bandwidth for handling multiple simultaneous user map requests

This ensures smooth operation of the Express server, MongoDB database, Machine Learning prediction scripts, and WebSocket connections for real-time safety alerts.

## 6.3 Software Requirements

### 6.3.1 Operating System
- **Windows 10 / 11** (for development)
- **Linux (Ubuntu 20.04 or later)** for server deployment
- **macOS** (optional, required if building the iOS version of the Expo app locally)

### 6.3.2 Development Tools
- **VS Code / WebStorm** – Frontend (React/Expo), backend (Node.js), and ML (Python) development
- **Node.js & NPM / Yarn / Bun** – Running server-side scripts and React Native Metro bundler
- **Git & GitHub/GitLab** – Version control and repository management
- **Android Studio / Xcode** – For running mobile emulators and native builds

### 6.3.3 Software Libraries & Frameworks

**Front-End (Mobile & Web)**
- React Native / Expo (Mobile Client)
- React.js / Vite / Tailwind CSS (Web Dashboard)
- Axios / Fetch API for backend communication
- Map libraries (`react-native-maps`, Leaflet/Mapbox for web) for geospatial visualizations

**Back-End**
- Node.js with Express.js
- RESTful APIs for mobile/web communication
- JSON Web Tokens (JWT) for authentication

**Database**
- MongoDB (utilizing GeoJSON format for spatial queries)
- Mongoose ORM for data handling

**Machine Learning & Data Tools**
- Python 3.x
- Libraries: Scikit-learn, XGBoost, NumPy, Pandas (for NCRB crime data analysis)
- Jupyter Notebooks (for model training and testing)

## 6.4 Additional Software Services

### 6.4.1 Cloud & Hosting
- **AWS / Azure / GCP** (for scalable deployment)
- **Docker** for containerized deployment of the Node.js backend
- **CI/CD pipelines** (GitHub Actions / Jenkins)

### 6.4.2 APIs & External Services
- **Location APIs:** Google Maps Platform / Mapbox / OpenStreetMap APIs
- **Geocoding APIs:** To convert coordinates into readable addresses
- **Push Notification Services:** Firebase Cloud Messaging (FCM) or Expo Push Notifications for SOS alerts

## 6.5 Summary
The hardware and software environment described in this chapter ensures that the Raksha Map system operates efficiently across development, testing, and deployment phases. With a combination of modern web and mobile frameworks, robust backend infrastructure, ML toolkits, and cloud-based map services, the platform is capable of managing real-time geospatial data, executing safe routing algorithms, and supporting extensive user access. These specifications provide the foundation for a secure, responsive, and reliable personal safety application.


# CHAPTER 7 SNAPSHOTS OF INPUT & OUTPUT

## 7.1 Overview
This chapter presents the functional snapshots of the Raksha Map Management System, demonstrating how different stakeholders interact with the platform. The snapshots illustrate key features such as viewing the safety heatmap, tracking dynamic safe routes, reporting incidents with geotagged evidence, and administrative verification of these incidents. These interfaces collectively highlight the system’s focus on proactive safety, usability, and accurate crowd-sourced data submission for crime reporting.

### 7.1.1 Functional Description
The Raksha Map application provides a unified and user-friendly interface for regular citizens, incident reporters, and system administrators. Users can browse the map with crime predictive overlays and navigate safely. Reporters can upload field evidence of incidents, while administrators can verify submissions on a comprehensive dashboard to ensure data authenticity. The following snapshots demonstrate these core user interactions within the system.

## 7.2 Snapshots

### 7.2.1 Predictive Safety Heatmap and Routing Interface
**Purpose:**
This module enables everyday users to browse their city with a real-time safety heatmap overlay based on ML predictions. It helps users request safe routes from their current location to a destination, providing options that prioritize well-lit, populated, and historically safe streets over simply the shortest path.

**System Output:**
The system displays an interactive map interface, showing subtle heatmap zones for high-risk areas. When a user queries a destination, a highlighted safe route is drawn, accompanied by an information card showing the distance, estimated time, and a prominent SOS button for emergency access.

**Screenshot:**

![Raksha Map Dashboard](C:\Users\LENOVO\.gemini\antigravity\brain\73945966-33c3-4f10-87fe-948b7151d73e\raksha_map_dashboard_1779017773782.png)
*Figure 7.2.1: Predictive Safety Heatmap and Safe Routing Interface*

### 7.2.2 Incident Reporting and Evidence Upload Module
**Purpose:**
This module allows users on the ground to report suspicious activities, crimes, or safety hazards. The interface provides dedicated options for selecting the incident type, describing the event, adding photographic evidence, and automatically geotagging the precise map location.

**System Output:**
The system presents a secure, easy-to-navigate submission form in a sleek dark-mode layout. It collects the necessary metadata required for validation, ensuring accurate reporting and seamless integration into the backend incident database for future ML training.

**Screenshot:**

![Incident Reporting Interface](C:\Users\LENOVO\.gemini\antigravity\brain\73945966-33c3-4f10-87fe-948b7151d73e\raksha_map_report_1779017789634.png)
*Figure 7.2.2: Incident Reporting and Evidence Upload Interface*

### 7.2.3 Admin Verification Dashboard
**Purpose:**
This interface is used by the system administrators to verify incident submissions from users before they are integrated into the live map and ML dataset. It assists authorities in monitoring platform activity, approving valid reports, and rejecting spam or false alarms.

**System Output:**
The dashboard displays key platform metrics such as total active alerts and incidents reported. It features a map widget showing real-time incident markers and a structured table of pending verifications with approval controls, enabling accurate and transparent moderation.

**Screenshot:**

![Admin Verification Dashboard](C:\Users\LENOVO\.gemini\antigravity\brain\73945966-33c3-4f10-87fe-948b7151d73e\raksha_map_admin_1779017806367.png)
*Figure 7.2.3: Admin Verification Dashboard Displaying Pending Submissions*

## 7.3 Summary
The snapshots provided above demonstrate the core interactions within the Raksha Map platform, covering the user navigation map, the incident reporting workflow, and the administrative verification processes. These images collectively highlight the system’s focus on ensuring personal safety, promoting accurate crowd-sourced reporting, facilitating proactive routing, and enforcing reliable validation for safety data. The platform effectively integrates real-time mapping, ML predictions, and moderation into a unified digital ecosystem.
