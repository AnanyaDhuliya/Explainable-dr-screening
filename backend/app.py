import re

from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
from PIL import Image

from database import (
    delete_screening,
    get_screening,
    image_path,
    init_db,
    list_screenings,
    save_screening,
)
from model_service import predict_with_heatmap
from quality import MESSAGES, check_quality

app = Flask(__name__)
CORS(app)

app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024
ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png"}
LOW_CONFIDENCE = 0.5

init_db()


def recommendation_level(pred, probs):
    severe_risk = probs[3] + probs[4]
    if pred >= 3 or severe_risk >= 0.30:
        return "red"
    if pred == 2:
        return "yellow"
    return "green"


def clean_patient(form):
    """Returns (patient dict, None) or (None, error_code)."""
    if form.get("consent") != "true":
        return None, "no_consent"
    name = " ".join(form.get("patient_name", "").split())
    if len(name) < 2 or len(name) > 80:
        return None, "bad_name"
    phone = re.sub(r"[\s\-]", "", form.get("patient_phone", ""))
    if not re.fullmatch(r"\+?\d{10,13}", phone):
        return None, "bad_phone"
    age = form.get("patient_age", "").strip()
    if age and not (age.isdigit() and 0 < int(age) < 121):
        return None, "bad_age"
    return {"name": name, "phone": phone, "age": age}, None


@app.route("/api/health")
def health():
    return jsonify({"status": "ok", "message": "Backend is running"})


@app.route("/api/analyze", methods=["POST"])
def analyze():
    # 1. Was a file sent?
    if "image" not in request.files:
        return jsonify({"error": "No image was uploaded.", "error_code": "no_image"}), 400
    file = request.files["image"]
    if file.filename == "":
        return jsonify({"error": "No file was selected.", "error_code": "no_file"}), 400

    # 2. Patient details and consent
    patient, problem = clean_patient(request.form)
    if problem:
        return jsonify({"error": "Invalid patient details.", "error_code": problem}), 400

    # 3. Is the extension allowed?
    extension = file.filename.rsplit(".", 1)[-1].lower()
    if extension not in ALLOWED_EXTENSIONS:
        return jsonify({"error": "Only JPG and PNG images are allowed.", "error_code": "bad_type"}), 400

    # 4. Is it a real, readable image?
    try:
        Image.open(file.stream).verify()
        file.stream.seek(0)
        image = Image.open(file.stream)
        image.load()
        width, height = image.size
    except Exception:
        return jsonify({"error": "The file is not a valid image.", "error_code": "invalid_image"}), 400

    # 5. Big enough?
    if width < 200 or height < 200:
        return jsonify({"error": "Image is too small. Use at least 200 x 200 pixels.", "error_code": "too_small"}), 400

    # 6. Good enough to analyze?
    quality = check_quality(image)
    if quality["problem"]:
        return jsonify({"error": MESSAGES[quality["problem"]], "error_code": quality["problem"]}), 400

    # 7. Run the model
    result = predict_with_heatmap(image)
    result.update({
        "status": "ok",
        "low_confidence": result["confidence"] < LOW_CONFIDENCE,
        "recommendation_level": recommendation_level(result["prediction"], result["probabilities"]),
        "width": width,
        "height": height,
    })

    # 8. Save the record, the patient details and the images
    result["screening_id"] = save_screening(result, patient, image)
    return jsonify(result)


@app.route("/api/history")
def history():
    return jsonify({"status": "ok", "screenings": list_screenings()})


@app.route("/api/history/<screening_id>")
def history_item(screening_id):
    item = get_screening(screening_id)
    if item is None:
        return jsonify({"error": "Screening not found.", "error_code": "not_found"}), 404
    return jsonify({"status": "ok", "screening": item})


@app.route("/api/history/<screening_id>", methods=["DELETE"])
def history_delete(screening_id):
    if not delete_screening(screening_id):
        return jsonify({"error": "Screening not found.", "error_code": "not_found"}), 404
    return jsonify({"status": "ok"})


@app.route("/api/history/<screening_id>/image/<kind>")
def history_image(screening_id, kind):
    path = image_path(screening_id, kind)
    if path is None:
        return jsonify({"error": "Image not found.", "error_code": "not_found"}), 404
    return send_file(path, mimetype="image/png")


@app.errorhandler(413)
def file_too_large(error):
    return jsonify({"error": "File is too large. Maximum size is 5 MB.", "error_code": "too_large"}), 413


if __name__ == "__main__":
    app.run(debug=True, port=5000)