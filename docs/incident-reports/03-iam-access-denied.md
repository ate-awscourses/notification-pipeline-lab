# Incident Report 03: Broken IAM Policy (`ses:SendEmail` AccessDenied)

- **Symptom:** `/health` returned `200 OK` and Expo Go showed green `Pipeline Health`, but all outgoing emails failed with `FAILED` status.
- **Root Cause:** `notification-pipeline-runtime-policy` in `src/infra/main.tf` was missing `ses:SendEmail` (replaced with `ses:ListIdentities`), causing AWS SES to return `AccessDenied`.
- **Troubleshooting Steps:** Inspected Grafana Worker CloudWatch Logs to isolate the exact missing IAM action (`ses:SendEmail`), then ran `git diff src/infra/main.tf` to pinpoint the policy regression.
- **Resolution:** Restored `ses:SendEmail` in `main.tf`, ran `terraform apply`, purged the failed message from the DLQ, and verified email delivery (`SENT`).
- **Prevention:** Require `terraform plan` peer review on IAM policy changes and run an automated smoke test after every infrastructure deploy.

[../screenshots/03-iam-access-denied.png]
