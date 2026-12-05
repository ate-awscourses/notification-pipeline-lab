variable "aws_region" {
  description = "AWS region for all resources"
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Prefix used for naming AWS resources"
  type        = string
  default     = "notification-pipeline"
}

variable "sender_email" {
  description = "Verified SES email address for sending test emails"
  type        = string
  default     = "ateeee1995@gmail.com"
}
