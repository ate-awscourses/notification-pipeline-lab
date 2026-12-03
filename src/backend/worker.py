import json
import os
import time

import boto3

AWS_REGION = os.getenv("AWS_REGION", "us-east-1")
SQS_QUEUE_URL = os.environ["SQS_QUEUE_URL"]
DYNAMODB_TABLE = os.environ["DYNAMODB_TABLE"]
SENDER_EMAIL = os.environ["SENDER_EMAIL"]
LOG_GROUP = os.getenv("CLOUDWATCH_LOG_GROUP", "/notification-pipeline/worker")
LOG_STREAM = "pi5-worker"

sqs = boto3.client("sqs", region_name=AWS_REGION)
ses = boto3.client("ses", region_name=AWS_REGION)
sns = boto3.client("sns", region_name=AWS_REGION)
logs = boto3.client("logs", region_name=AWS_REGION)
table = boto3.resource("dynamodb", region_name=AWS_REGION).Table(DYNAMODB_TABLE)


def log_to_cloudwatch(message: str):
    print(message, flush=True)
    try:
        logs.create_log_stream(logGroupName=LOG_GROUP, logStreamName=LOG_STREAM)
    except logs.exceptions.ResourceAlreadyExistsException:
        pass
    except Exception:
        return

    try:
        logs.put_log_events(
            logGroupName=LOG_GROUP,
            logStreamName=LOG_STREAM,
            logEvents=[{"timestamp": int(time.time() * 1000), "message": message}],
        )
    except Exception as exc:
        print(f"[CloudWatch warning] {exc}", flush=True)


def update_status(notif_id: str, status: str, error: str | None = None):
    if error:
        table.update_item(
            Key={"id": notif_id},
            UpdateExpression="SET #s = :s, #e = :e",
            ExpressionAttributeNames={"#s": "status", "#e": "error"},
            ExpressionAttributeValues={":s": status, ":e": error},
        )
    else:
        table.update_item(
            Key={"id": notif_id},
            UpdateExpression="SET #s = :s REMOVE #e",
            ExpressionAttributeNames={"#s": "status", "#e": "error"},
            ExpressionAttributeValues={":s": status},
        )


def process_message(body: dict):
    notif_id = body["id"]
    channel = body["channel"]
    recipient = body["recipient"]
    message = body["message"]
    subject = body.get("subject", "Pi 5 Pipeline Alert")

    if channel == "EMAIL":
        ses.send_email(
            Source=SENDER_EMAIL,
            Destination={"ToAddresses": [recipient]},
            Message={
                "Subject": {"Data": subject},
                "Body": {"Text": {"Data": message}},
            },
        )
    elif channel == "SMS":
        sns.publish(PhoneNumber=recipient, Message=message)
    else:
        raise ValueError(f"Unsupported channel: {channel}")


def main():
    log_to_cloudwatch("Worker started. Polling SQS...")
    while True:
        response = sqs.receive_message(
            QueueUrl=SQS_QUEUE_URL,
            MaxNumberOfMessages=1,
            WaitTimeSeconds=10,
        )
        for msg in response.get("Messages", []):
            body = json.loads(msg["Body"])
            notif_id = body["id"]
            try:
                log_to_cloudwatch(f"Processing {notif_id} ({body['channel']}) -> {body['recipient']}")
                process_message(body)
                update_status(notif_id, "SENT")
                sqs.delete_message(QueueUrl=SQS_QUEUE_URL, ReceiptHandle=msg["ReceiptHandle"])
                log_to_cloudwatch(f"SUCCESS {notif_id}: marked SENT")
            except Exception as exc:
                err_msg = str(exc)
                log_to_cloudwatch(f"ERROR {notif_id}: {err_msg}")
                update_status(notif_id, "FAILED", err_msg)


if __name__ == "__main__":
    main()
