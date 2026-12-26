# 🚦 NEARMISS AI
### The Accident That Never Happened.
**Detect danger before it becomes an accident.**

NEARMISS AI is an AI-powered road safety intelligence platform designed to identify and analyse potentially dangerous interactions between pedestrians, two-wheelers and other road users using traffic video analysis.

Traditional road safety systems often focus on accidents that have already happened. But what about the dangerous situations that almost resulted in an accident?

A pedestrian narrowly avoiding a vehicle. A two-wheeler suddenly braking to avoid a collision. Vehicles repeatedly creating dangerous conflicts at an intersection.

These near-miss situations are important warning signs, yet many go undocumented.

**NEARMISS AI aims to turn these hidden warning signs into actionable road safety intelligence.**

---

## 🌍 The Problem

Road safety analysis is often reactive rather than preventive.

- Near-miss incidents frequently go unreported.
- Dangerous interactions may remain invisible in traditional accident databases.
- Repeated conflict patterns at risky locations can go unnoticed.
- Authorities need better ways to analyse existing traffic footage.
- Preventive interventions are difficult to prioritise without supporting evidence.

A road does not have to experience an accident to be dangerous.

## 💡 Our Solution

NEARMISS AI introduces a proactive approach to road safety by analysing traffic footage and transforming visual evidence into understandable risk insights.

The platform aims to connect video investigation, computer vision, risk intelligence, geographical visualisation and preventive intervention planning in one unified system.

### 🔄 How It Works

```text
       TRAFFIC VIDEO
             |
             v
      VIDEO VALIDATION
             |
             v
       FRAME EXTRACTION
             |
             v
       COMPUTER VISION
             |
             v
    OBJECT DETECTION & TRACKING
             |
             v
      MOVEMENT ANALYSIS
             |
             v
    POTENTIAL CONFLICT ANALYSIS
             |
             v
       RISK INTELLIGENCE
             |
             v
      AI INVESTIGATION
             |
             v
    PREVENTIVE INTERVENTIONS
```

---

## ✨ Key Features

### 1. 🎥 Video Investigator
Upload traffic footage and investigate potentially dangerous road-user interactions.

- Traffic video upload and validation.
- Video frame extraction.
- Computer vision-based road-user analysis.
- Object detection and tracking when compatible models are available.
- Movement and proximity analysis.
- Potential conflict assessment.
- Transparent investigation results.

### 2. 📊 Risk Intelligence
Transform individual investigations into meaningful road safety insights.

- Analyse potential conflict patterns.
- Organise findings by risk category.
- Identify recurring risk indicators.
- Present evidence supporting risk assessments.

### 3. 🗺️ Interactive Risk Map
Visualise investigated locations and explore geographical risk patterns.

- Interactive geographical map.
- Investigation location markers.
- Risk-level visualisation.
- Location-based investigation insights.
- Filtering and exploration of available records.

### 4. 🤖 AI Investigator
Make complex investigation results easier to understand.

- AI-assisted investigation summaries.
- Explanation of potential risk patterns.
- Evidence-based insights.
- Preventive recommendations.

### 5. 🛡️ Intervention Planner
Move beyond identifying problems towards preventing them.

- Suggest potential road-safety interventions.
- Highlight locations requiring further attention.
- Recommend measures such as improved signage, pedestrian crossings and traffic calming.
- Support evidence-based prioritisation.

### 6. 📁 Investigation History
Maintain a record of previous investigations.

- Access previous investigation records.
- Review findings.
- Compare available investigation information over time.

---

## 🧠 Technology & AI

NEARMISS AI combines computer vision, video processing and generative AI to support road safety analysis.

| Technology | Purpose |
|---|---|
| Computer Vision | Understand visual information in traffic footage |
| Object Detection | Identify road users such as pedestrians, motorcycles and cars |
| Object Tracking | Follow detected road users across video frames |
| Motion Analysis | Study movement and interactions between road users |
| Risk Assessment | Evaluate potential conflict indicators |
| Generative AI | Explain findings and assist with investigation summaries |
| Geospatial Visualisation | Display investigation locations and risk patterns |

**Important:** Generative AI explanations are distinct from computer vision observations. Risk estimates are not guaranteed accident predictions. Metrics such as Time-to-Collision (TTC) should only be calculated when sufficient temporal and motion information is available.

---

## 🏗️ System Architecture

NEARMISS AI is organised into the following functional layers:

| Layer | Responsibility |
|---|---|
| Input Layer | Traffic videos and investigation metadata |
| Processing Layer | Video validation, frame extraction and preprocessing |
| Computer Vision Layer | Road-user detection and tracking |
| Analysis Layer | Movement analysis and potential conflict assessment |
| Intelligence Layer | Risk interpretation and evidence aggregation |
| AI Layer | Investigation explanations and intervention suggestions |
| Presentation Layer | Dashboard, Risk Map, Investigation History and reports |

---

## 🎯 Target Users

NEARMISS AI is designed to support organisations and professionals involved in road safety.

- Traffic police departments.
- Urban planners.
- Municipal authorities.
- Smart city teams.
- Road safety researchers.
- Traffic management centres.

---

## 🌱 Expected Impact

Our vision is to make road safety more proactive and evidence-driven.

Potential benefits include:

- Earlier identification of potentially dangerous road locations.
- Better understanding of pedestrian and two-wheeler risks.
- Improved use of existing traffic footage.
- Data-supported road infrastructure planning.
- Evidence-based prioritisation of safety interventions.
- Support for preventive rather than purely reactive road safety strategies.

NEARMISS AI is intended as a decision-support platform, not a replacement for professional road safety assessments.

---

## 🚀 Getting Started

### Prerequisites

Before running the project, ensure you have the dependencies required by the repository.

Common requirements may include:

- Node.js
- npm
- Git
- Python, if the computer vision backend is enabled.

### Installation

**1. Clone the repository**

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

**2. Navigate into the project**

```bash
cd NEARMISS-AI
```

**3. Install dependencies**

```bash
npm install
```

**4. Configure environment variables**

Create a `.env` file using the environment variable names documented in the project's configuration or example environment file.

Never commit API keys, credentials or private configuration files.

**5. Start the development server**

```bash
npm run dev
```

Use the local URL printed in your terminal to access the application.

> Note: These are the standard frontend setup steps. If your repository uses a separate backend, Python worker or additional services, follow their respective installation and startup instructions.

---

## 🔐 Data Integrity & Responsible AI

Road safety is a critical application domain. NEARMISS AI follows an evidence-first approach.

- Does not treat every close interaction as a confirmed near-miss.
- Does not fabricate object detections, tracking IDs or TTC values.
- Distinguishes observed information from estimated risk.
- Does not invent geographical coordinates.
- Communicates uncertainty when evidence is insufficient.
- Treats AI-generated recommendations as suggestions requiring human review.

NEARMISS AI is a research and decision-support prototype, not a certified accident prediction or emergency response system.

---

## 🔮 Future Scope

Our future development roadmap includes:

- Improved real-time traffic video analysis.
- More robust multi-object tracking.
- Better trajectory and conflict analysis.
- Historical risk-pattern comparison.
- Integration with additional traffic camera sources.
- Advanced geographical risk intelligence.
- Improved intervention recommendation models.
- Evaluation using larger, appropriately annotated traffic datasets.

---

## 🏆 Project Vision

We believe road safety should not begin after an accident.

Every dangerous interaction is an opportunity to understand what went wrong and prevent something worse from happening.

**NEARMISS AI — The Accident That Never Happened.**

*Detect danger before it becomes an accident.*

---

## 👥 Team

**Project:** NEARMISS AI  
**Domain:** Artificial Intelligence | Computer Vision | Road Safety  
**Project Type:** AI-powered Road Safety Intelligence Platform

Developed as part of a road safety hackathon initiative.

---

⭐ If you find this project interesting, consider starring the repository and following its development.
