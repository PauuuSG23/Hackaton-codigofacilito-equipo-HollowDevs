import boto3

polly = boto3.client("polly", region_name="us-east-2")

def texto_a_voz(texto: str) -> bytes:
    """
    Convierte texto a audio MP3 con Amazon Polly.
    Voz: Lupe (español latinoamericano)
    """
    response = polly.synthesize_speech(
        Text=texto[:3000],        # Polly acepta hasta 3000 caracteres
        OutputFormat="mp3",
        VoiceId="Lupe",
        LanguageCode="es-US"
    )
    return response["AudioStream"].read()
