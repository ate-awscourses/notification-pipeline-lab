# Incident Report 05: AWS SES Sandbox Rejection (`MessageRejected`)

- **Symptom:** SMS notifications succeeded (`SENT`), but Email notifications failed with `MessageRejected: Email address is not verified` in region `US-EAST-1`.
- **Root Cause:** AWS SES accounts start in Sandbox mode, requiring both sender and recipient addresses to be verified in the target region (`us-east-1`). `andyte.awscourses@gmail.com` was still `Pending`.
- **Troubleshooting Steps:** Identified the exact `MessageRejected` error in Grafana Worker CloudWatch Logs and confirmed `VerificationStatus: Pending` via `aws ses get-identity-verification-attributes`.
- **Resolution:** Re-sent the verification email with `aws ses verify-email-identity --region us-east-1`, clicked the confirmation link in Gmail, and verified `SENT` delivery from Expo Go.
- **Prevention:** Track all required SES identities in Terraform (`aws_ses_email_identity`) and verify status before running integration tests.
