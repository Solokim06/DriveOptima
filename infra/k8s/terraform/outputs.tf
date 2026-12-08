output "aws_region" {
  description = "AWS region hosting this DriveOptima deployment."
  value       = var.aws_region
}

output "environment" {
  description = "Deployment environment."
  value       = var.environment
}

output "account_id" {
  description = "AWS account identifier."
  value       = data.aws_caller_identity.current.account_id
}

output "vpc_id" {
  description = "ID of the DriveOptima VPC."
  value       = module.network.vpc_id
}

output "public_subnet_ids" {
  description = "Public subnet identifiers."
  value       = module.network.public_subnet_ids
}

output "private_subnet_ids" {
  description = "Private application subnet identifiers."
  value       = module.network.private_subnet_ids
}

output "database_subnet_ids" {
  description = "Isolated database subnet identifiers."
  value       = module.network.database_subnet_ids
}

output "database_endpoint" {
  description = "Managed PostgreSQL endpoint."
  value       = module.database.endpoint
}

output "database_port" {
  description = "Managed PostgreSQL listener port."
  value       = module.database.port
}

output "database_name" {
  description = "Provisioned application database name."
  value       = module.database.database_name
}

output "redis_endpoint" {
  description = "Managed Redis primary endpoint."
  value       = module.redis_mqtt.redis_endpoint
}

output "redis_port" {
  description = "Managed Redis listener port."
  value       = module.redis_mqtt.redis_port
}

output "mqtt_endpoint" {
  description = "Private MQTT broker endpoint."
  value       = module.redis_mqtt.mqtt_endpoint
}

output "mqtt_port" {
  description = "Private MQTT TLS listener port."
  value       = module.redis_mqtt.mqtt_port
}

output "storage_bucket_name" {
  description = "Private object storage bucket name."
  value       = module.storage.bucket_name
}

output "storage_bucket_arn" {
  description = "Object storage bucket ARN."
  value       = module.storage.bucket_arn
}

output "database_kms_key_arn" {
  description = "KMS key ARN used for database encryption."
  value       = module.kms_secrets.database_key_arn
}

output "application_kms_key_arn" {
  description = "KMS key ARN used for application secrets and cache encryption."
  value       = module.kms_secrets.application_key_arn
}

output "storage_kms_key_arn" {
  description = "KMS key ARN used for object storage encryption."
  value       = module.kms_secrets.storage_key_arn
}

output "application_workload_role_arn" {
  description = "IAM role ARN intended for trusted application workloads."
  value       = module.iam.application_workload_role_arn
}

output "iot_workload_role_arn" {
  description = "IAM role ARN intended for IoT ingestion workloads."
  value       = module.iam.iot_workload_role_arn
}
