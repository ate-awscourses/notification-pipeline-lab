import json
import os
import uuid
from datetime import datetime, timezone
from typing import List, Optional

import boto3
import strawberry
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from strawberry.fastapi import GraphQLRouter

AWS_REGION = os.getenv("AWS_REGION", "us-east-1")
SQS_QUEUE_URL = os.environ["SQS_QUEUE_URL"]
DYNAMODB_TABLE = os.environ["DYNAMODB_TABLE"]

sqs = boto3.client("sqs", region_name=AWS_REGION)
dynamodb = boto3.resource("dynamodb", region_name=AWS_REGION)
table = dynamodb.Table(DYNAMODB_TABLE)


@strawberry.type
class Notification:
    id: str
    channel: str
    recipient: str
    message: str
    status: str
    error: Optional[str]
    created_at: str


@strawberry.type
class Query:
    @strawberry.field
    def notifications(self) -> List[Notification]:
        response = table.scan()
        items = response.get("Items", [])
        items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
        return [
            Notification(
                id=item["id"],
                channel=item["channel"],
                recipient=item["recipient"],
                message=item["message"],
                status=item["status"],
                error=item.get("error"),
                created_at=item["created_at"],
            )
            for item in items
        ]


@strawberry.type
class Mutation:
    @strawberry.mutation
    def send_notification(
        self,
        channel: str,
        recipient: str,
        message: str,
        subject: Optional[str] = "Pi 5 Pipeline Alert",
    ) -> Notification:
        notif_id = str(uuid.uuid4())
        created_at = datetime.now(timezone.utc).isoformat()
        clean_channel = channel.strip().upper()

        item = {
            "id": notif_id,
            "channel": clean_channel,
            "recipient": recipient.strip(),
            "subject": subject,
            "message": message,
            "status": "QUEUED",
            "error": None,
            "created_at": created_at,
        }

        # 1. Save initial QUEUED record in DynamoDB
        table.put_item(Item={k: v for k, v in item.items() if v is not None})

        # 2. Push job into SQS
        sqs.send_message(
            QueueUrl=SQS_QUEUE_URL,
            MessageBody=json.dumps(item),
        )

        return Notification(**item)


schema = strawberry.Schema(query=Query, mutation=Mutation)
graphql_app = GraphQLRouter(schema)

app = FastAPI(title="Notification Pipeline API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(graphql_app, prefix="/graphql")


@app.get("/health")
def health_check():
    try:
        table.load()
        sqs.get_queue_attributes(QueueUrl=SQS_QUEUE_URL, AttributeNames=["QueueArn"])
        return {"status": "ok", "dynamodb": "connected", "sqs": "connected"}
    except Exception as exc:
        raise HTTPException(status_code=503, detail=str(exc))
