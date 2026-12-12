from flask import Flask, request, jsonify, Response, render_template
from bedrock_service import analizar_imagen
from polly_service import texto_a_voz
from s3_service import guardar_imagen

app = Flask(__name__)

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/analizar", methods=["POST"])
def analizar():
    """Analiza imagen y devuelve descripción en texto."""
    if "imagen" not in request.files:
        return jsonify({"error": "No se envió ninguna imagen"}), 400

    archivo = request.files["imagen"]
    imagen_bytes = archivo.read()
    formato = archivo.filename.split(".")[-1].lower()
    tipo = request.form.get("tipo", "general")  # formulario, pantalla, documento, general

    # Guardar en S3
    guardar_imagen(imagen_bytes, formato)

    # Analizar con Nova 2 Lite
    resultado = analizar_imagen(imagen_bytes, formato, tipo)

    return jsonify(resultado)

@app.route("/audio", methods=["POST"])
def audio():
    """Analiza imagen y devuelve descripción en audio MP3."""
    if "imagen" not in request.files:
        return jsonify({"error": "No se envió ninguna imagen"}), 400

    archivo = request.files["imagen"]
    imagen_bytes = archivo.read()
    formato = archivo.filename.split(".")[-1].lower()
    tipo = request.form.get("tipo", "general")

    # Analizar con Nova 2 Lite
    resultado = analizar_imagen(imagen_bytes, formato, tipo)
    descripcion = resultado["descripcion"]

    # Convertir a audio con Polly
    audio_bytes = texto_a_voz(descripcion)

    return Response(audio_bytes, mimetype="audio/mpeg")

if __name__ == "__main__":
    app.run(debug=True, port=5000)
