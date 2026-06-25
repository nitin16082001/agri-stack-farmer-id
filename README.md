# agri-stack-farmer-id
# Agristack : Farmer ID Card Portal 🌾

A lightweight, secure, and fully responsive web application built to register farmers, generate official Farmer Identity Cards, and manage farmer databases. The system includes a dedicated, highly precise printing module optimized for standard 4x6 inch photo paper.

## 🚀 Features

* **Secure Authentication:** Login system for portal administrators.
* **Dashboard Analytics:** Real-time statistics on total registrations, daily additions, and PDF download counts.
* **Farmer Registration:** Comprehensive form to capture demographic data, Aadhaar details, and upload profile photos and signatures.
* **Automated ID Card Generation:** Dynamically generates dual-sided (Front & Back) ID cards complete with functional QR codes.
* **Advanced Printing Module:** * Engineered strictly for **4x6 inch photo paper**.
    * Maintains a precise 5mm outer margin and 5mm inner margin around the dotted cutting guides.
    * "Print Preview (No Save)" capability for quick physical proofs without hitting the database.
* **PDF Export:** High-resolution PDF downloads of generated ID cards using `html2canvas` and `jsPDF`.
* **Data Management:** Full CRUD (Create, Read, Update, Delete) capabilities with a searchable history table.

## 🛠️ Technology Stack

* **Frontend:** HTML5, CSS3, Vanilla JavaScript
* **Backend / Database:** [Supabase](https://supabase.com/) (PostgreSQL via REST API)
* **Libraries:**
    * `qrcode.js` - For dynamic QR code generation.
    * `html2canvas` - For capturing DOM elements as images.
    * `jsPDF` - For client-side PDF compilation.

## 📂 Project Structure

```text
├── images/
│   ├── agristack.jpeg       # Portal branding
│   └── farmer.jpeg          # ID Card illustration
├── index.html               # Secure Login Page
├── dashboard.html           # Analytics Dashboard
├── new-farmer.html          # Registration & Data Entry
├── history.html             # Database Records & Search
├── view-card.html           # Digital Preview & PDF Download
├── edit-card.html           # Modify Existing Records
├── print-card.html          # Dedicated 4x6 Print Layout Engine
├── style.css                # Global styles and strict @media print rules
└── script.js                # Core application logic & Supabase API calls

