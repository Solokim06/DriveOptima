terraform {
  required_version = ">= 1.9.0, < 2.0.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  backend "s3" {
    bucket       = "driveoptima-terraform-state"
    key          = "global/terraform.tfstate"
    region       = "us-east-1"
    encrypt      = true
    use_lockfile = true
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = local.common_tags
  }
}

locals {
  name_prefix = "${var.project_name}-${var.environment}"

  common_tags = {
    Project          = var.project_name
    Environment      = var.environment
    ManagedBy        = "Terraform"
    Platform         = "DriveOptima Global"
    DataClassification = "Confidential"
  }
}

module "network" {
  source = "./modules/network"

  name_prefix       = local.name_prefix
  vpc_cidr          = var.vpc_cidr
  availability_zones = var.availability_zones
  public_subnet_cidrs  = var.public_subnet_cidrs
  private_subnet_cidrs = var.private_subnet_cidrs
  database_subnet_cidrs = var.database_subnet_cidrs
  enable_nat_gateway = var.enable_nat_gateway
  single_nat_gateway = var.single_nat_gateway
}

module "kms_secrets" {
  source = "./modules/kms-secrets"

  name_prefix       = local.name_prefix
  deletion_window_in_days = var.kms_deletion_window_in_days
  enable_key_rotation = true
}

module "iam" {
  source = "./modules/iam"

  name_prefix = local.name_prefix
  aws_region  = var.aws_region
  account_id  = data.aws_caller_identity.current.account_id
}

module "database" {
  source = "./modules/database"

  name_prefix          = local.name_prefix
  vpc_id               = module.network.vpc_id
  database_subnet_ids  = module.network.database_subnet_ids
  database_security_group_id = module.network.database_security_group_id
  kms_key_arn          = module.kms_secrets.database_key_arn
  database_name        = var.database_name
  database_username    = var.database_username
  database_instance_class = var.database_instance_class
  database_engine_version = var.database_engine_version
  database_storage_gb  = var.database_storage_gb
  database_multi_az    = var.database_multi_az
  database_backup_days = var.database_backup_days
}

module "redis_mqtt" {
  source = "./modules/redis-mqtt"

  name_prefix          = local.name_prefix
  vpc_id               = module.network.vpc_id
  private_subnet_ids   = module.network.private_subnet_ids
  redis_security_group_id = module.network.redis_security_group_id
  mqtt_security_group_id  = module.network.mqtt_security_group_id
  kms_key_arn          = module.kms_secrets.application_key_arn
  redis_node_type      = var.redis_node_type
  redis_engine_version = var.redis_engine_version
  redis_num_cache_nodes = var.redis_num_cache_nodes
}

module "storage" {
  source = "./modules/storage"

  name_prefix = local.name_prefix
  kms_key_arn = module.kms_secrets.storage_key_arn
  force_destroy = var.storage_force_destroy
  versioning_enabled = true
  lifecycle_expiration_days = var.storage_lifecycle_expiration_days
}

data "aws_caller_identity" "current" {}
