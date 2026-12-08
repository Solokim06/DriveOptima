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
  description = "Prefix for database infrastructure resources."
  type        = string
}

variable "vpc_id" {
  description = "VPC containing the database."
  type        = string
}

variable "database_subnet_ids" {
  description = "Private database subnet identifiers."
  type        = list(string)
}

variable "database_security_group_id" {
  description = "Security group controlling database access."
  type        = string
}

variable "kms_key_arn" {
  description = "KMS key ARN used for database encryption and managed credentials."
  type        = string
}

variable "database_name" {
  description = "Initial PostgreSQL database name."
  type        = string
}

variable "database_username" {
  description = "Master database username; AWS RDS PostgreSQL usernames are limited to 16 characters."
  type        = string
  sensitive   = true

  validation {
    condition     = length(var.database_username) >= 1 && length(var.database_username) <= 16
    error_message = "The PostgreSQL master username must contain between 1 and 16 characters."
  }
}

variable "database_instance_class" {
  description = "RDS instance class."
  type        = string
}

variable "database_engine_version" {
  description = "PostgreSQL engine version supported in the selected region."
  type        = string
}

variable "database_storage_gb" {
  description = "Initial allocated database storage in GiB."
  type        = number
}

variable "database_multi_az" {
  description = "Whether to deploy the database across multiple availability zones."
  type        = bool
}

variable "database_backup_days" {
  description = "Automated backup retention period."
  type        = number
}

resource "aws_db_subnet_group" "this" {
  name        = "${var.name_prefix}-database"
  description = "Private subnet group for DriveOptima PostgreSQL."
  subnet_ids  = var.database_subnet_ids

  tags = {
    Name      = "${var.name_prefix}-database"
    Component = "database"
  }
}

resource "aws_db_parameter_group" "this" {
  name        = "${var.name_prefix}-postgres16"
  family      = "postgres16"
  description = "Security and operational settings for DriveOptima PostgreSQL."

  parameter {
    name         = "rds.force_ssl"
    value        = "1"
    apply_method = "immediate"
  }

  parameter {
    name         = "log_min_duration_statement"
    value        = "1000"
    apply_method = "immediate"
  }

  parameter {
    name         = "log_connections"
    value        = "1"
    apply_method = "immediate"
  }

  parameter {
    name         = "log_disconnections"
    value        = "1"
    apply_method = "immediate"
  }

  tags = {
    Name      = "${var.name_prefix}-postgres16"
    Component = "database"
  }
}

resource "aws_db_instance" "this" {
  identifier = "${var.name_prefix}-postgres"

  engine         = "postgres"
  engine_version = var.database_engine_version
  instance_class = var.database_instance_class

  db_name  = var.database_name
  username = var.database_username
  port     = 5432

  manage_master_user_password   = true
  master_user_secret_kms_key_id = var.kms_key_arn

  allocated_storage     = var.database_storage_gb
  max_allocated_storage = max(var.database_storage_gb * 2, 200)
  storage_type          = "gp3"
  storage_encrypted     = true
  kms_key_id            = var.kms_key_arn

  db_subnet_group_name   = aws_db_subnet_group.this.name
  vpc_security_group_ids = [var.database_security_group_id]
  parameter_group_name   = aws_db_parameter_group.this.name
  publicly_accessible   = false
  multi_az               = var.database_multi_az

  backup_retention_period = var.database_backup_days
  backup_window           = "19:00-20:00"
  maintenance_window      = "sun:20:00-sun:21:00"
  copy_tags_to_snapshot   = true

  auto_minor_version_upgrade = true
  apply_immediately          = false
  deletion_protection        = true
  skip_final_snapshot        = false
  final_snapshot_identifier  = "${var.name_prefix}-postgres-final"

  enabled_cloudwatch_logs_exports = [
    "postgresql",
    "upgrade"
  ]

  performance_insights_enabled          = true
  performance_insights_kms_key_id       = var.kms_key_arn
  performance_insights_retention_period = 7

  monitoring_interval = 0

  lifecycle {
    prevent_destroy = true
  }

  tags = {
    Name         = "${var.name_prefix}-postgres"
    Component    = "database"
    DataClass    = "confidential"
    BackupPolicy = "automated"
  }
}

output "endpoint" {
  description = "Private PostgreSQL endpoint hostname."
  value       = aws_db_instance.this.address
}

output "port" {
  description = "PostgreSQL listener port."
  value       = aws_db_instance.this.port
}

output "database_name" {
  description = "Initial application database name."
  value       = aws_db_instance.this.db_name
}

output "instance_identifier" {
  description = "RDS instance identifier."
  value       = aws_db_instance.this.identifier
}

output "master_user_secret_arn" {
  description = "ARN of the AWS Secrets Manager secret containing the RDS-managed master credentials."
  value       = aws_db_instance.this.master_user_secret[0].secret_arn
  sensitive   = true
}

output "security_group_id" {
  description = "Security group attached to the database instance."
  value       = var.database_security_group_id
}
