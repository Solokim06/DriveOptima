variable "project_name" {
  description = "Short project identifier used in AWS resource names."
  type        = string
  default     = "driveoptima"
  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{2,20}$", var.project_name))
    error_message = "Project name must be 3-21 lowercase letters, digits or hyphens and start with a letter."
  }
}

variable "environment" {
  description = "Deployment environment."
  type        = string
  default     = "staging"
  validation {
    condition     = contains(["development", "staging", "production"], var.environment)
    error_message = "Environment must be development, staging or production."
  }
}

variable "aws_region" {
  description = "AWS region for the deployment."
  type        = string
  default     = "us-east-1"
}

variable "vpc_cidr" {
  description = "IPv4 CIDR block for the deployment VPC."
  type        = string
  default     = "10.40.0.0/16"
  validation {
    condition     = can(cidrnetmask(var.vpc_cidr))
    error_message = "VPC CIDR must be a valid IPv4 CIDR block."
  }
}

variable "availability_zones" {
  description = "Availability zones used by the deployment."
  type        = list(string)
  default     = ["us-east-1a", "us-east-1b", "us-east-1c"]
  validation {
    condition     = length(var.availability_zones) >= 2 && length(distinct(var.availability_zones)) == length(var.availability_zones)
    error_message = "Specify at least two distinct availability zones."
  }
}

variable "public_subnet_cidrs" {
  description = "CIDR blocks for public load-balancer subnets."
  type        = list(string)
  default     = ["10.40.0.0/20", "10.40.16.0/20", "10.40.32.0/20"]
}

variable "private_subnet_cidrs" {
  description = "CIDR blocks for private application subnets."
  type        = list(string)
  default     = ["10.40.64.0/20", "10.40.80.0/20", "10.40.96.0/20"]
}

variable "database_subnet_cidrs" {
  description = "CIDR blocks for isolated database subnets."
  type        = list(string)
  default     = ["10.40.128.0/20", "10.40.144.0/20", "10.40.160.0/20"]
}

variable "enable_nat_gateway" {
  description = "Whether private subnets receive outbound internet access through NAT."
  type        = bool
  default     = true
}

variable "single_nat_gateway" {
  description = "Use one NAT gateway instead of one per availability zone. Not recommended for production."
  type        = bool
  default     = false
}

variable "kms_deletion_window_in_days" {
  description = "Waiting period before a scheduled KMS key deletion."
  type        = number
  default     = 30
  validation {
    condition     = var.kms_deletion_window_in_days >= 7 && var.kms_deletion_window_in_days <= 30
    error_message = "KMS deletion window must be between 7 and 30 days."
  }
}

variable "database_name" {
  description = "Initial PostgreSQL database name."
  type        = string
  default     = "driveoptima"
  validation {
    condition     = can(regex("^[a-zA-Z][a-zA-Z0-9_]{0,62}$", var.database_name))
    error_message = "Database name must start with a letter and contain only letters, digits or underscores."
  }
}

variable "database_username" {
  description = "Initial database administrator username. Password is managed separately."
  type        = string
  default     = "driveoptima_admin"
  sensitive   = true
}

variable "database_instance_class" {
  description = "RDS PostgreSQL instance class."
  type        = string
  default     = "db.t4g.medium"
}

variable "database_engine_version" {
  description = "Supported PostgreSQL engine version for the selected AWS region."
  type        = string
  default     = "16.4"
}

variable "database_storage_gb" {
  description = "Initial allocated database storage in GiB."
  type        = number
  default     = 100
  validation {
    condition     = var.database_storage_gb >= 20 && var.database_storage_gb <= 65536
    error_message = "Database storage must be between 20 and 65536 GiB."
  }
}

variable "database_multi_az" {
  description = "Enable Multi-AZ database deployment."
  type        = bool
  default     = true
}

variable "database_backup_days" {
  description = "Automated database backup retention in days."
  type        = number
  default     = 14
  validation {
    condition     = var.database_backup_days >= 1 && var.database_backup_days <= 35
    error_message = "Database backup retention must be between 1 and 35 days."
  }
}

variable "redis_node_type" {
  description = "ElastiCache Redis-compatible node type."
  type        = string
  default     = "cache.t4g.medium"
}

variable "redis_engine_version" {
  description = "Redis-compatible engine version supported by AWS."
  type        = string
  default     = "7.1"
}

variable "redis_num_cache_nodes" {
  description = "Number of cache nodes for the replication group."
  type        = number
  default     = 2
  validation {
    condition     = var.redis_num_cache_nodes >= 2 && var.redis_num_cache_nodes <= 6
    error_message = "Redis cache node count must be between 2 and 6."
  }
}

variable "storage_force_destroy" {
  description = "Allow deletion of non-empty object storage buckets. Keep false for production."
  type        = bool
  default     = false
}

variable "storage_lifecycle_expiration_days" {
  description = "Lifecycle age in days for objects explicitly designated for expiration."
  type        = number
  default     = 365
  validation {
    condition     = var.storage_lifecycle_expiration_days >= 30
    error_message = "Storage lifecycle expiration must be at least 30 days."
  }
}
