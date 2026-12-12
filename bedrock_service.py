import boto3
import json
import base64

bedrock = boto3.client("bedrock-runtime", region_name="us-east-2")

PROMPTS = {
    "formulario": (
        "Eres un asistente de accesibilidad digital. "
        "Analiza este formulario web y explica paso a paso cómo llenarlo. "
        "Describe cada campo, qué información pide y cómo completarlo. "
        "Usa lenguaje simple. Responde en español."
    ),
    "pantalla": (
        "Eres un lector de pantalla inteligente. "
        "Describe esta interfaz para una persona con discapacidad visual. "
        "Menciona: título, menús, botones y sus acciones, campos disponibles "
        "y el flujo para completar la tarea. Responde en español."
    ),
    "documento": (
        "Eres un asistente de accesibilidad. "
        "Lee y explica este documento de forma simple. "
        "Resume los puntos importantes y explica qué debe hacer el usuario. "
        "Responde en español."
    ),
    "general": (
        "Eres un asistente de accesibilidad digital. "
        "Describe esta imagen de forma clara para una persona con discapacidad visual. "
        "Incluye colores, texto visible, botones y cualquier acción posible. "
        "Responde en español."
    )
}

def analizar_imagen(imagen_bytes: bytes, formato: str, tipo: str = "general") -> dict:
    """
    Analiza una imagen con Amazon Nova 2 Lite.
    tipo: 'formulario', 'pantalla', 'documento', 'general'
    """
    if formato == "jpg":
        formato = "jpeg"

    imagen_b64 = base64.b64encode(imagen_bytes).decode("utf-8")
    prompt = PROMPTS.get(tipo, PROMPTS["general"])

    payload = {
        "messages": [
            {
                "role": "user",
                "content": [
                    {
                        "image": {
                            "format": formato,
                            "source": {"bytes": imagen_b64}
                        }
                    },
                    {"text": prompt}
                ]
            }
        ],
        "inferenceConfig": {
            "maxTokens": 1024,
            "temperature": 0.3
        }
    }

    response = bedrock.invoke_model(
        modelId="us.amazon.nova-2-lite-v1:0",
        body=json.dumps(payload),
        contentType="application/json",
        accept="application/json"
    )

    body = json.loads(response["body"].read())
    return {
        "descripcion": body["output"]["message"]["content"][0]["text"],
        "tokens_usados": body.get("usage", {})
    }
