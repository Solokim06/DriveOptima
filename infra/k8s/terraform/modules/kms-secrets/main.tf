terraform {
  required_version = ">= 1.9.0, < 2.0.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

variable "name_prefix" {
  description = "Prefix for encryption key resources."
  type        = string
}

variable "deletion_window_in_days" {
  description = "Waiting period before a scheduled KMS key deletion."
  type        = number

  validation {
    condition     = var.deletion_window_in_days >= 7 && var.deletion_window_in_days <= 30
    error_message = "KMS deletion window must be between 7 and 30 days."
  }
}

variable "enable_key_rotation" {
  description = "Enable automatic annual rotation of eligible symmetric encryption keys."
  type        = bool
  default     = true
}

data "aws_caller_identity" "current" {}
data "aws_partition" "current" {}

data "aws_iam_policy_document" "key_policy" {
  statement {
    sid    = "EnableAccountIAMDelegation"
    effect = "Allow"

    principals {
      type = "AWS"
      identifiers = [
        "arn:${data.aws_partition.current.partition}:iam::${data.aws_caller_identity.current.account_id}:root"
      ]
    }

    actions = [
      "kms:DescribeKey",
      "kms:ListResourceTags",
      "kms:GetKeyPolicy",
      "kms:PutKeyPolicy",
      "kms:EnableKey",
      "kms:DisableKey",
      "kms:EnableKeyRotation",
      "kms:DisableKeyRotation",
      "kms:ScheduleKeyDeletion",
      "kms:CancelKeyDeletion",
      "kms:CreateAlias",
      "kms:UpdateAlias",
      "kms:DeleteAlias",
      "kms:TagResource",
      "kms:UntagResource"
    ]

    resources = ["*"]
  }

  statement {
    sid    = "AllowCryptographicOperationsThroughAWSServices"
    effect = "Allow"

    principals {
      type        = "AWS"
      identifiers = ["*"]
    }

    actions = [
      "kms:Encrypt",
      "kms:Decrypt",
      "kms:ReEncrypt*",
      "kms:GenerateDataKey*",
      "kms:DescribeKey"
    ]

    resources = ["*"]

    condition {
      test     = "StringEquals"
      variable = "kms:CallerAccount"
      values   = [data.aws_caller_identity.current.account_id]
    }

    condition {
      test     = "StringEquals"
      variable = "kms:ViaService"
      values = [
        "rds.${data.aws_region.current.name}.amazonaws.com",
        "secretsmanager.${data.aws_region.current.name}.amazonaws.com",
        "s3.${data.aws_region.current.name}.amazonaws.com",
        "elasticache.${data.aws_region.current.name}.amazonaws.com"
      ]
    }
  }
}

data "aws_region" "current" {}

resource "aws_kms_key" "database" {
  description             = "${var.name_prefix} PostgreSQL and database backup encryption"
  deletion_window_in_days = var.deletion_window_in_days
  enable_key_rotation     = var.enable_key_rotation
  key_usage               = "ENCRYPT_DECRYPT"
  customer_master_key_spec = "SYMMETRIC_DEFAULT"
  multi_region            = false
  policy                  = data.aws_iam_policy_document.key_policy.json

  lifecycle {
    prevent_destroy = true
  }

  tags = {
    Name      = "${var.name_prefix}-database-key"
    Component = "database-encryption"
  }
}

resource "aws_kms_key" "application" {
  description             = "${var.name_prefix} application secrets and cache encryption"
  deletion_window_in_days = var.deletion_window_in_days
  enable_key_rotation     = var.enable_key_rotation
  key_usage               = "ENCRYPT_DECRYPT"
  customer_master_key_spec = "SYMMETRIC_DEFAULT"
  multi_region            = false
  policy                  = data.aws_iam_policy_document.key_policy.json

  lifecycle {
    prevent_destroy = true
  }

  tags = {
    Name      = "${var.name_prefix}-application-key"
    Component = "application-encryption"
  }
}

resource "aws_kms_key" "storage" {
  description             = "${var.name_prefix} object storage and archival encryption"
  deletion_window_in_days = var.deletion_window_in_days
  enable_key_rotation     = var.enable_key_rotation
  key_usage               = "ENCRYPT_DECRYPT"
  customer_master_key_spec = "SYMMETRIC_DEFAULT"
  multi_region            = false
  policy                  = data.aws_iam_policy_document.key_policy.json

  lifecycle {
    prevent_destroy = true
  }

  tags = {
    Name      = "${var.name_prefix}-storage-key"
    Component = "storage-encryption"
  }
}

resource "aws_kms_alias" "database" {
  name          = "alias/${var.name_prefix}/database"
  target_key_id = aws_kms_key.database.key_id
}

resource "aws_kms_alias" "application" {
  name          = "alias/${var.name_prefix}/application"
  target_key_id = aws_kms_key.application.key_id
}

resource "aws_kms_alias" "storage" {
  name          = "alias/${var.name_prefix}/storage"
  target_key_id = aws_kms_key.storage.key_id
}

output "database_key_arn" {
  description = "KMS key ARN for database encryption."
  value       = aws_kms_key.database.arn
}

output "application_key_arn" {
  description = "KMS key ARN for application and cache encryption."
  value       = aws_kms_key.application.arn
}

output "storage_key_arn" {
  description = "KMS key ARN for object storage encryption."
  value       = aws_kms_key.storage.arn
}
