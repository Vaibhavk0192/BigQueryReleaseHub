# BigQuery Release Hub 🚀

BigQuery Release Hub is a modern, responsive web application built with **Python Flask** and **Vanilla Web Tech (HTML, CSS, JS)**. It fetches the official Google Cloud BigQuery release notes Atom feed, parses the daily digests into granular, individual updates, and presents them in a premium glassmorphic dark-theme dashboard.

Users can easily filter, search, copy updates, and directly compose and preview tweets using a custom Twitter Web Intent integration that respects character limits.

---

## 🌟 Key Features

1. **Granular Update Splitting**: Official release notes combine multiple updates per day into a single feed item. The backend parses and splits these entries by `<h3>` tags, formatting them into separate cards (Features, Changes, Issues, Deprecations, Notices) for easier scanning.
2. **Instant Search & Filtering**: Client-side filtering allows users to search keywords or filter by release type (e.g. Features, Issues) instantly.
3. **Smart Tweet Composer**: 
   - Pre-fills a tweet draft with the update date, type, core text, and source link.
   - **Safe Auto-Truncation**: Dynamically clips only the update text to fit precisely within the 280-character limit, ensuring URLs, dates, and hashtags are never broken.
   - **SVG Radial Progress Meter**: Visually guides the user as they approach or exceed the character limit.
   - **Hashtag Suggestions**: Clickable tag chips to add relevant hashtags (`#BigQuery`, `#GoogleCloud`, `#GCP`) without duplicate tags.
4. **Caching & Fallback Resiliency**:
   - Implements a 5-minute memory cache on the Flask backend to minimize requests to Google's servers.
   - Includes a manual "Refresh" button that forces a fresh XML pull.
   - Gracefully falls back to cached data in case of connection dropouts.

---

## 🛠️ Technology Stack

* **Backend**: Python 3.x, Flask
* **Frontend**: Vanilla HTML5, Vanilla CSS3 (Custom Variables, Animations, Glassmorphism), Vanilla JavaScript (ES6)
* **XML Parsing**: Python Standard Library (`xml.etree.ElementTree`) — zero external feed-parsing dependencies.

---

## 🚀 Getting Started

### Prerequisites
* Python 3.6 or higher
* Flask (`pip install flask`)

### Installation & Run

1. **Clone the repository**:
   ```bash
   git clone https://github.com/Vaibhavk0192/BigQueryReleaseHub.git
   cd BigQueryReleaseHub
   ```

2. **Run the Flask application**:
   ```bash
   python app.py
   ```

3. **Access the Web App**:
   Open your browser and navigate to **[http://127.0.0.1:5000](http://127.0.0.1:5000)**.

---

## 📁 Project Structure

```text
BigQueryReleaseHub/
├── app.py                  # Flask application & Atom feed parser
├── templates/
│   └── index.html          # Main HTML structure & Tweet composer modal
├── static/
│   ├── css/
│   │   └── style.css       # Premium dark mode stylesheet & animations
│   └── js/
│       └── app.js          # Core frontend controller (fetch, filter, clipboard, modal)
├── .gitignore              # Project gitignore rules
└── README.md               # Project documentation
```

---

## 📜 License

This project is licensed under the MIT License. Feel free to use and modify it.
