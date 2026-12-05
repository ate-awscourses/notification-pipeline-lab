# Incident Report 04: FastAPI Backend Unreachable

- **Symptom:** Expo Go mobile app banner turned red (`Pipeline Health: OFFLINE: Network request failed`) and GraphQL requests timed out.
- **Root Cause:** The `notify-api` Docker container on the Raspberry Pi 5 was stopped, closing port `8000`.
- **Troubleshooting Steps:** Tested `curl http://localhost:8000/health` locally on the Pi 5 (`Failed to connect`) and ran `docker compose ps` to confirm `notify-api` was down.
- **Resolution:** Restarted the API container (`docker compose start api`) and verified `/health` returned `200 OK`.
- **Prevention:** Use `restart: unless-stopped` in `docker-compose.yml` and monitor `/health` uptime from Grafana.

[../screenshots/04-api-offline.png]
