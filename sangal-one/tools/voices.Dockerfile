FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir piper-tts==1.3.0 faster-whisper==1.1.1 requests
# pyworld carries a melody over to a generated voice (voice_melody.py), it has to be compiled
RUN apt-get update && apt-get install -y --no-install-recommends g++ && pip install --no-cache-dir "setuptools<81" pyworld==0.3.5 && apt-get purge -y --auto-remove g++ && rm -rf /var/lib/apt/lists/*
