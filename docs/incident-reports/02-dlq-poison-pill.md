# Incident Report 02: Poison Pill Message & SQS Dead Letter Queue

- **Symptom:** CloudWatch alarm `notification-pipeline-dlq-not-empty` triggered, Grafana DLQ panel rose from 0 to 1, and mobile app displayed `FAILED` status.
- **Root Cause:** A GraphQL mutation submitted an unsupported channel (`PIGEON`), causing `worker.py` to raise `ValueError: Unsupported channel: PIGEON` on all 3 SQS retry attempts before redriving to the DLQ.
- **Troubleshooting Steps:** Checked Grafana Worker CloudWatch Logs for the exact exception, then ran `aws sqs receive-message` on the DLQ URL to inspect the malformed payload.
- **Resolution:** Purged the invalid message from `notification-pipeline-dlq` using `aws sqs purge-queue` and verified the CloudWatch alarm returned to `OK`.
- **Prevention:** Add strict channel allow-list validation (`EMAIL` or `SMS` only) in FastAPI (`app.py`) so invalid requests return a `400`/GraphQL validation error before entering SQS.

[../screenshots/02-dlq-poison-pill.png]
