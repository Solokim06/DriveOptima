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
  description = "Prefix used to name messaging and cache resources."
  type        = string
}

variable "vpc_id" {
  description = "VPC containing the private workloads."
  type        = string
}

variable "private_subnet_ids" {
  description = "Private subnet IDs used by Redis and RabbitMQ."
  type        = list(string)

  validation {
    condition     = length(var.private_subnet_ids) >= 2
    error_message = "At least two private subnets are required for highly available deployment."
  }
}

variable "redis_security_group_id" {
  description = "Security group controlling Redis access."
  type        = string
}

variable "mqtt_security_group_id" {
  description = "Security group controlling messaging broker access."
  type        = string
}

variable "kms_key_arn" {
  description = "KMS key ARN used to encrypt Redis at rest."
  type        = string
}

variable "redis_node_type" {
  description = "ElastiCache node instance type."
  type        = string
}

variable "redis_engine_version" {
  description = "Redis engine version."
  type        = string
}

variable "redis_num_cache_nodes" {
  description = "Number of Redis cache nodes, including replicas."
  type        = number

  validation {
    condition     = var.redis_num_cache_nodes >= 2 && var.redis_num_cache_nodes <= 6
    error_message = "Redis must have between 2 and 6 nodes."
  }
}

variable "rabbitmq_instance_type" {
  description = "Amazon MQ RabbitMQ broker instance type."
  type        = string
  default     = "mq.m7g.medium"
}

variable "rabbitmq_engine_version" {
  description = "Amazon MQ RabbitMQ engine version supported by the selected instance type."
  type        = string
  default     = "3.13"
}

variable "rabbitmq_username" {
  description = "Initial RabbitMQ administrator username. Supply through a secure variable."
  type        = string
  sensitive   = true

  validation {
    condition     = length(var.rabbitmq_username) >= 8 && length(var.rabbitmq_username) <= 128
    error_message = "RabbitMQ username must contain between 8 and 128 characters."
  }
}

variable "rabbitmq_password" {
  description = "Initial RabbitMQ administrator password. Supply through a secure variable."
  type        = string
  sensitive   = true

  validation {
    condition     = length(var.rabbitmq_password) >= 16 && length(var.rabbitmq_password) <= 128
    error_message = "RabbitMQ password must contain between 16 and 128 characters."
  }
}

variable "rabbitmq_deployment_mode" {
  description = "Amazon MQ deployment mode."
  type        = string
  default     = "CLUSTER_MULTI_AZ"

  validation {
    condition = contains([
      "SINGLE_INSTANCE",
      "ACTIVE_STANDBY_MULTI_AZ",
      "CLUSTER_MULTI_AZ"
    ], var.rabbitmq_deployment_mode)
    error_message = "Unsupported Amazon MQ deployment mode."
  }
}

locals {
  common_tags = {
    ManagedBy = "Terraform"
    Project   = "DriveOptima"
    Component = "messaging-cache"
  }

  redis_replicas_per_node_group = var.redis_num_cache_nodes - 1
}

resource "aws_elasticache_subnet_group" "redis" {
  name        = "${var.name_prefix}-redis-subnets"
  description = "Private subnets for DriveOptima Redis."
  subnet_ids  = var.private_subnet_ids

  tags = local.common_tags
}

resource "aws_elasticache_parameter_group" "redis" {
  name        = "${var.name_prefix}-redis-parameters"
  family      = "redis7"
  description = "DriveOptima Redis 7 configuration."

  parameter {
    name  = "timeout"
    value = "300"
  }

  parameter {
    name  = "tcp-keepalive"
    value = "60"
  }

  tags = local.common_tags
}

resource "aws_elasticache_replication_group" "redis" {
  replication_group_id = "${var.name_prefix}-redis"
  description          = "DriveOptima private Redis cache and session store."

  engine               = "redis"
  engine_version       = var.redis_engine_version
  node_type            = var.redis_node_type
  port                 = 6379
  parameter_group_name = aws_elasticache_parameter_group.redis.name

  num_cache_clusters = var.redis_num_cache_nodes

  automatic_failover_enabled = true
  multi_az_enabled           = true

  subnet_group_name  = aws_elasticache_subnet_group.redis.name
  security_group_ids = [var.redis_security_group_id]

  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
  kms_key_id                 = var.kms_key_arn

  auth_token = random_password.redis_auth.result

  snapshot_retention_limit = 7
  snapshot_window          = "03:00-04:00"
  maintenance_window       = "sun:04:00-sun:05:00"

  auto_minor_version_upgrade = true
  apply_immediately          = false

  notification_topic_arn = null

  tags = merge(local.common_tags, {
    Name = "${var.name_prefix}-redis"
  })

  lifecycle {
    prevent_destroy = true
  }
}

resource "random_password" "redis_auth" {
  length           = 48
  special          = true
  override_special = "!&#$^<>-"
}

resource "aws_secretsmanager_secret" "redis_auth" {
  name                    = "${var.name_prefix}/redis/auth"
  description             = "Redis authentication token for DriveOptima workloads."
  kms_key_id              = var.kms_key_arn
  recovery_window_in_days = 30

  tags = local.common_tags
}

resource "aws_secretsmanager_secret_version" "redis_auth" {
  secret_id = aws_secretsmanager_secret.redis_auth.id

  secret_string = jsonencode({
    username = "default"
    password = random_password.redis_auth.result
    host     = aws_elasticache_replication_group.redis.primary_endpoint_address
    port     = 6379
    tls      = true
  })
}

resource "aws_mq_broker" "rabbitmq" {
  broker_name = "${var.name_prefix}-rabbitmq"

  engine_type        = "RabbitMQ"
  engine_version     = var.rabbitmq_engine_version
  host_instance_type = var.rabbitmq_instance_type
  deployment_mode    = var.rabbitmq_deployment_mode

  publicly_accessible = false

  subnet_ids         = slice(var.private_subnet_ids, 0, 2)
  security_groups    = [var.mqtt_security_group_id]
  auto_minor_version_upgrade = true

  user {
    username = var.rabbitmq_username
    password = var.rabbitmq_password
  }

  logs {
    general = true
  }

  encryption_options {
    use_aws_owned_key = false
    kms_key_id        = var.kms_key_arn
  }

  maintenance_window_start_time {
    day_of_week = "SUNDAY"
    time_of_day = "04:00"
    time_zone   = "UTC"
  }

  tags = merge(local.common_tags, {
    Name = "${var.name_prefix}-rabbitmq"
  })
}

output "redis_endpoint" {
  description = "Private Redis primary endpoint."
  value       = aws_elasticache_replication_group.redis.primary_endpoint_address
}

output "redis_port" {
  description = "Redis TLS port."
  value       = aws_elasticache_replication_group.redis.port
}

output "redis_reader_endpoint" {
  description = "Private Redis reader endpoint."
  value       = aws_elasticache_replication_group.redis.reader_endpoint_address
}

output "redis_auth_secret_arn" {
  description = "Secrets Manager ARN containing Redis authentication details."
  value       = aws_secretsmanager_secret.redis_auth.arn
}

output "mqtt_endpoint" {
  description = "Private RabbitMQ broker endpoint. This is not an MQTT endpoint."
  value       = aws_mq_broker.rabbitmq.instances[0].endpoints[0]
}

output "mqtt_port" {
  description = "RabbitMQ AMQPS endpoint port."
  value       = 5671
}

output "rabbitmq_console_endpoint" {
  description = "Private RabbitMQ management console endpoint."
  value       = aws_mq_broker.rabbitmq.instances[0].console_url
}

output "rabbitmq_secret_name" {
  description = "Secrets Manager name for the RabbitMQ credentials."
  value       = aws_mq_broker.rabbitmq.instances[0].console_url
}
