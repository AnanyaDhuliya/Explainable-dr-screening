# Explainable AI for Diabetic Retinopathy Screening

A web-based screening-support prototype that analyses retinal (fundus) photographs, predicts one of five diabetic retinopathy severity levels, and shows a Grad-CAM heatmap with the evidence behind the prediction. Built for healthcare workers in rural India, with an English and Hindi interface.

> **Disclaimer:** This is a student prototype for screening support only. It is **not** a medical diagnosis tool and has **not** been clinically validated. A qualified eye specialist must confirm every result.

## Features

- Retinal image upload with drag and drop, preview and validation
- Image quality check (blur, brightness, not-a-retina detection)
- Five-level prediction: No DR, Mild, Moderate, Severe, Proliferative
- Grad-CAM heatmap, zoomed focus area and a plain-language "why" panel
- Traffic-light referral advice (green, yellow, red) and low-confidence warning
- Patient details with consent, searchable history grouped by severity
- Printable PDF report that includes the AI explanation
- Staff login (doctor, nurse, health worker) with hashed passwords and sessions
- English and Hindi interface

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS, React Router |
| Backend | Python, Flask |
| Model | PyTorch, torchvision (ResNet50, transfer learning) |
| Explainability | Grad-CAM |
| Database | SQLite |
| Evaluation | scikit-learn |

## Model results

Trained and tested on the APTOS 2019 dataset (550 held-out test images):

| Metric | Value |
|---|---|
| Accuracy | 0.765 |
| Macro-F1 | 0.601 |
| Sensitivity (referable DR, level 2+) | 0.910 |
| Specificity (referable DR, level 2+) | 0.905 |

Mild, Severe and Proliferative classes are weaker because they have few examples. See `docs/` for the full report and confusion matrix.

## Project structure

```
backend/    Flask API, model loading, Grad-CAM, quality check, database, login
frontend/   React website
ml/         Training notebooks and scripts
docs/       Metrics report, confusion matrix, test table
data/       Datasets (not in Git)
```

## Setup

**Requirements:** Python 3.13, Node.js (LTS), Git.

### 1. Clone

```
git clone https://github.com/AnanyaDhuliya/explainable-dr-screening.git
cd explainable-dr-screening
```

### 2. Backend

```
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt --extra-index-url https://download.pytorch.org/whl/cpu
```

Then add two things that are **not** in the repository:

1. `backend/dr_model.pth`: the trained model weights (get the file from the project team).
2. `backend/.env` containing one line, with your own secret:
   ```
   DR_SIGNUP_CODE=choose-a-long-secret-code
   ```

Run it:

```
python app.py
```

### 3. Frontend

In a second terminal:

```
cd frontend
npm install
npm run dev
```

## Privacy and security

- Passwords are hashed, and sessions use HttpOnly cookies that expire after 8 hours.
- Patient routes require login, and sign-up needs a hospital access code.
- Patient data (`screenings.db`, `backend/records/`) is git-ignored. Use only fake patient data for demos.
- Not ready for a public server: it would need HTTPS, `debug=False`, a production server and a data-protection review.

## Limitations

- Trained on one dataset (APTOS 2019) with one split, and not clinically validated.
- Performance on other cameras and populations is not measured.
- Weak on Mild, Severe and Proliferative cases.
- The "not a retina" check is a colour and corner heuristic.
- The heatmap shows where the model looked, not proof that something is wrong there.
- Checkpoints were compared using the test set, so the reported score may be slightly optimistic.

## Dataset

APTOS 2019 Blindness Detection (Kaggle). Check the dataset's licence and terms before reuse. The dataset images are not included in this repository.

## Future work

External testing on another dataset, training on more data, offline single-command deployment, admin approval of accounts, doctor remarks and a follow-up tracker.

## Authors

Ananya Dhuliya
Akash Kala
