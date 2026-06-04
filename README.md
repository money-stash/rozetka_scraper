# 🕷 Rozetka Scraper

> Парсер товарів з [rozetka.com.ua](https://rozetka.com.ua) з веб-інтерфейсом для керування задачами в реальному часі.

[![Demo](https://img.youtube.com/vi/8WPY_UpqOtM/maxresdefault.jpg)](https://youtu.be/8WPY_UpqOtM)

---

## Зміст

- [Можливості](#можливості)
- [Стек](#стек)
- [Структура проекту](#структура-проекту)
- [Встановлення](#встановлення)
- [Запуск](#запуск)
- [Використання](#використання)
- [Формати експорту](#формати-експорту)
- [English version](#-rozetka-scraper-1)

---

## Можливості

- Збирає **назву**, **ціну** та **фото** товарів з будь-якої категорії Rozetka
- Підтримує **фільтри** в URL (`producer=apple`, `price=1000-5000` тощо)
- Автоматична **пагінація** — обходить усі сторінки або до вказаного ліміту
- Обхід **Cloudflare** через `playwright-stealth` + рандомні затримки
- Веб-інтерфейс з **live-прогресом** через WebSocket
- Кілька задач **паралельно** — кожна зі своїм логом і превʼю товарів
- Перемикач мов інтерфейсу **UA / EN**
- Експорт у **JSON** та **CSV** (з нумерацією рядків)

---

## Стек

| Шар | Технологія |
|---|---|
| Парсинг | [Playwright](https://playwright.dev/python/) + [playwright-stealth](https://github.com/AtuboDad/playwright_stealth) |
| Backend | [FastAPI](https://fastapi.tiangolo.com/) + [uvicorn](https://www.uvicorn.org/) |
| Realtime | WebSocket (вбудований у FastAPI) |
| Frontend | Vanilla JS + CSS (без фреймворків) |

---

## Структура проекту

```
rozetka_scraper/
├── app/
│   ├── __init__.py
│   ├── scraper.py      # логіка Playwright: обхід сторінок, витяг даних
│   ├── state.py        # in-memory сховище задач + broadcast WS-повідомлень
│   ├── routes.py       # REST API: /api/jobs/*
│   └── ws.py           # WebSocket endpoint: /ws/{job_id}
├── static/
│   ├── index.html      # розмітка інтерфейсу
│   ├── style.css       # стилі
│   └── app.js          # логіка UI, i18n, WS-клієнт
├── main.py             # точка входу, монтування роутів
├── requirements.txt
└── .gitignore
```

---

## Встановлення

**Вимоги:** Python 3.11+

```bash
# 1. Клонувати репозиторій
git clone https://github.com/your-username/rozetka-scraper.git
cd rozetka-scraper

# 2. Створити віртуальне середовище
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 3. Встановити залежності
pip install -r requirements.txt

# 4. Встановити браузер Chromium для Playwright
python -m playwright install chromium
```

---

## Запуск

```bash
python main.py
```

Відкрийте браузер: **http://localhost:8000**

---

## Використання

1. Вставте посилання на категорію Rozetka у поле вводу
2. За бажанням вкажіть максимальну кількість сторінок (залиште порожнім — обійде всі)
3. Натисніть **▶ Запустити**
4. Натисніть на картку задачі, щоб розкрити лог і превʼю товарів
5. Після завершення завантажте результат у **JSON** або **CSV**

**Приклади посилань:**

```
# Всі iPhone
https://rozetka.com.ua/ua/mobile-phones/c80003/producer=apple/

# Ноутбуки до 30 000 грн
https://rozetka.com.ua/ua/notebooks/c80004/price=0-30000/

# Телевізори Samsung
https://rozetka.com.ua/ua/televizory/c80037/producer=samsung/
```

---

## Формати експорту

### JSON
```json
[
  {
    "name": "Apple iPhone 17 Pro 256GB Deep Blue",
    "price": "61 999₴",
    "thumbnail": "https://content1.rozetka.com.ua/goods/images/...",
    "url": "https://rozetka.com.ua/ua/apple-iphone-17-pro-..."
  }
]
```

### CSV
```
#,Name,Price,Thumbnail,URL
1,"Apple iPhone 17 Pro 256GB Deep Blue","61 999₴",https://...,https://...
2,"Apple iPhone 17 256GB Black","46 799₴",https://...,https://...
```

---
---

# 🕷 Rozetka Scraper

> A product scraper for [rozetka.com.ua](https://rozetka.com.ua) with a web UI for managing scraping jobs in real time.

[![Demo](https://img.youtube.com/vi/8WPY_UpqOtM/maxresdefault.jpg)](https://youtu.be/8WPY_UpqOtM)

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Running](#running)
- [Usage](#usage)
- [Export Formats](#export-formats)

---

## Features

- Collects **name**, **price**, and **thumbnail** for every product in any Rozetka category
- Supports **URL filters** (`producer=apple`, `price=1000-5000`, etc.)
- Automatic **pagination** — iterates all pages or up to a specified limit
- **Cloudflare bypass** via `playwright-stealth` + randomised delays
- Web UI with **live progress** over WebSocket
- Multiple **concurrent jobs**, each with its own log and product preview
- **UA / EN** language switcher in the UI
- Export to **JSON** and **CSV** (with row numbering)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Scraping | [Playwright](https://playwright.dev/python/) + [playwright-stealth](https://github.com/AtuboDad/playwright_stealth) |
| Backend | [FastAPI](https://fastapi.tiangolo.com/) + [uvicorn](https://www.uvicorn.org/) |
| Realtime | WebSocket (built into FastAPI) |
| Frontend | Vanilla JS + CSS (no frameworks) |

---

## Project Structure

```
rozetka_scraper/
├── app/
│   ├── __init__.py
│   ├── scraper.py      # Playwright logic: page iteration, data extraction
│   ├── state.py        # In-memory job store + WebSocket broadcast
│   ├── routes.py       # REST API: /api/jobs/*
│   └── ws.py           # WebSocket endpoint: /ws/{job_id}
├── static/
│   ├── index.html      # UI markup
│   ├── style.css       # Styles
│   └── app.js          # UI logic, i18n, WebSocket client
├── main.py             # Entry point, router mounting
├── requirements.txt
└── .gitignore
```

---

## Installation

**Requirements:** Python 3.11+

```bash
# 1. Clone the repository
git clone https://github.com/your-username/rozetka-scraper.git
cd rozetka-scraper

# 2. Create a virtual environment
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Install the Playwright Chromium browser
python -m playwright install chromium
```

---

## Running

```bash
python main.py
```

Open your browser at **http://localhost:8000**

---

## Usage

1. Paste a Rozetka category URL into the input field
2. Optionally set a max page limit (leave empty to scrape all pages)
3. Click **▶ Start**
4. Click a job card to expand its log and product preview
5. When done, download the results as **JSON** or **CSV**

**Example URLs:**

```
# All iPhones
https://rozetka.com.ua/ua/mobile-phones/c80003/producer=apple/

# Laptops under 30 000 UAH
https://rozetka.com.ua/ua/notebooks/c80004/price=0-30000/

# Samsung TVs
https://rozetka.com.ua/ua/televizory/c80037/producer=samsung/
```

---

## Export Formats

### JSON
```json
[
  {
    "name": "Apple iPhone 17 Pro 256GB Deep Blue",
    "price": "61 999₴",
    "thumbnail": "https://content1.rozetka.com.ua/goods/images/...",
    "url": "https://rozetka.com.ua/ua/apple-iphone-17-pro-..."
  }
]
```

### CSV
```
#,Name,Price,Thumbnail,URL
1,"Apple iPhone 17 Pro 256GB Deep Blue","61 999₴",https://...,https://...
2,"Apple iPhone 17 256GB Black","46 799₴",https://...,https://...
```
