# Persönlicher Memory-MCP (SQLite + FTS5), Streamable HTTP auf Port 8000 (/mcp) für Open WebUI.
# Eine Instanz = eine Datenbank (Volume unter /data). Welche DB benutzt wird, legt die Verbindung fest.
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY server.py .
RUN mkdir /data && chown nobody /data
USER nobody
VOLUME /data
EXPOSE 8000
CMD ["python", "-u", "server.py"]
