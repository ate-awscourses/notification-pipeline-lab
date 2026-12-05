# Incident Report 01: Worker Container Down (SQS Backlog)

- **Symptom:** Mobile app health check showed `OK`, but new notifications remained stuck in `QUEUED` status. Grafana `SQS Main Queue Depth` spiked from 0 to 3.
- **Root Cause:** The `notify-worker` Docker container was stopped, halting SQS polling while `notify-api` continued enqueuing jobs.
- **Troubleshooting Steps:** Checked `docker compose ps` and confirmed `notify-worker` was not running; checked Grafana SQS depth to confirm messages were queued safely in AWS rather than lost.
- **Resolution:** Restarted the worker via `docker compose start worker` and verified all 3 queued messages processed (`SENT`) and queue depth returned to `0`.
- **Prevention:** Set `restart: unless-stopped` in Docker Compose and configure a CloudWatch Alarm on `ApproximateNumberOfMessagesVisible` if queue depth stays above 0 for more than 5 minutes.

[../screenshots/01-worker-down-grafana.png]
