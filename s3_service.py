import boto3
import uuid

s3 = boto3.client("s3", region_name="us-east-2")
BUCKET = "hackathon-accesibilidad-imagenes"  # el que creaste en el Paso 3

def guardar_imagen(imagen_bytes: bytes, formato: str) -> str:
    """Guarda una imagen en S3 y retorna la URL."""
    nombre = f"imagenes/{uuid.uuid4()}.{formato}"
    s3.put_object(
        Bucket=BUCKET,
        Key=nombre,
        Body=imagen_bytes,
        ContentType=f"image/{formato}"
    )
    return nombre
