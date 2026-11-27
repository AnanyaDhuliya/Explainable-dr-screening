from flask import Flask, jsonify, request
from flask_cors import CORS
from PIL import Image
from quality import MESSAGES, check_quality
from model_service import predict_with_heatmap

app = Flask(__name__)
CORS(app)

# Reject any upload larger than 5 MB
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png"}
LOW_CONFIDENCE = 0.5   # below this, the app warns the user


def recommendation_level(pred, probs):
    severe_risk = probs[3] + probs[4]
    if pred >= 3 or severe_risk >= 0.30:
        return "red"
    if pred == 2:
        return "yellow"
    return "green"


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

    # 2. Is the extension allowed?
    extension = file.filename.rsplit(".", 1)[-1].lower()
    if extension not in ALLOWED_EXTENSIONS:
        return jsonify({"error": "Only JPG and PNG images are allowed.", "error_code": "bad_type"}), 400

    # 3. Is it a real, readable image?
    try:
        Image.open(file.stream).verify()
        file.stream.seek(0)
        image = Image.open(file.stream)
        image.load()
        width, height = image.size
    except Exception:
        return jsonify({"error": "The file is not a valid image.", "error_code": "invalid_image"}), 400

    # 4. Is it big enough to be a useful retinal photo?
    if width < 200 or height < 200:
        return jsonify({"error": "Image is too small. Use at least 200 x 200 pixels.", "error_code": "too_small"}), 400

    # 5. Is the photo good enough to analyze?
    quality = check_quality(image)
    if quality["problem"]:
        return jsonify({
            "error": MESSAGES[quality["problem"]],
            "error_code": quality["problem"],
        }), 400
        
    # 5. Run the model
    result = predict_with_heatmap(image)
    result.update({
        "status": "ok",
        "low_confidence": result["confidence"] < LOW_CONFIDENCE,
       "recommendation_level": recommendation_level(result["prediction"], result["probabilities"]),
        "width": width,
        "height": height,
    })
    return jsonify(result)


@app.errorhandler(413)
def file_too_large(error):
    return jsonify({"error": "File is too large. Maximum size is 5 MB.", "error_code": "too_large"}), 413


if __name__ == "__main__":
    app.run(debug=True, port=5000)