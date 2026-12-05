output "sqs_queue_url" {
  value = aws_sqs_queue.main.url
}

output "sqs_dlq_url" {
  value = aws_sqs_queue.dlq.url
}

output "dynamodb_table_name" {
  value = aws_dynamodb_table.notifications.name
}

output "cloudwatch_log_group" {
  value = aws_cloudwatch_log_group.worker_logs.name
}

output "runtime_access_key_id" {
  value = aws_iam_access_key.runtime_key.id
}

output "runtime_secret_access_key" {
  value     = aws_iam_access_key.runtime_key.secret
  sensitive = true
}
