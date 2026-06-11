# FootballIQ — France Squad — Quick Start

## 1. Install Python dependencies
```
cd backend
python -m pip install -r requirements.txt
```

## 2. Generate data + train models (run once)
```
python generate_data.py
python train_models.py
```

## 3. Start the API server
```
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

## 4. Open the frontend
Open `frontend/index.html` in your browser (double-click or drag into Chrome).

## 5. Login credentials
| Username | Password    | Role    |
|----------|-------------|---------|
| admin    | admin123    | Admin   |
| coach    | coach123    | Coach   |
| analyst  | analyst123  | Analyst |

## API Docs
Visit http://localhost:8000/docs for the interactive Swagger UI.
