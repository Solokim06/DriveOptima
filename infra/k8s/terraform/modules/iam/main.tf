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
  description = "Prefix used for IAM role and policy names."
  type        = string
}

variable "aws_region" {
  description = "AWS region containing DriveOptima infrastructure."
  type        = string
}

variable "account_id" {
  description = "AWS account identifier."
  type        = string
}

variable "eks_oidc_provider_arn" {
  description = "ARN of the EKS OIDC identity provider."
  type        = string
}

variable "eks_oidc_provider_url" {
  description = "Issuer URL of the EKS OIDC identity provider without https://."
  type        = string
}

variable "application_namespace" {
  description = "Kubernetes namespace allowed to assume application workload role."
  type        = string
  default     = "driveoptima"
}

variable "application_service_accounts" {
  description = "Kubernetes service accounts permitted to assume application workload role."
  type        = list(string)
  default     = ["driveoptima-api"]
}

variable "iot_service_accounts" {
  description = "Kubernetes service accounts permitted to assume IoT workload role."
  type        = list(string)
  default     = ["driveoptima-worker-iot"]
}

locals {
  oidc_subjects = {
    application = [
      for account in var.application_service_accounts :
      "system:serviceaccount:${var.application_namespace}:${account}"
    ]
    iot = [
      for account in var.iot_service_accounts :
      "system:serviceaccount:${var.application_namespace}:${account}"
    ]
  }

  oidc_issuer_hostpath = replace(
    var.eks_oidc_provider_url,
    "https://",
    ""
  )
}

data "aws_iam_policy_document" "application_assume_role" {
  statement {
    sid     = "AllowTrustedApplicationServiceAccounts"
    effect  = "Allow"
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [var.eks_oidc_provider_arn]
    }

    condition {
      test     = "StringEquals"
      variable = "${local.oidc_issuer_hostpath}:aud"
      values   = ["sts.amazonaws.com"]
    }

    condition {
      test     = "StringLike"
      variable = "${local.oidc_issuer_hostpath}:sub"
      values   = local.oidc_subjects.application
    }
  }
}

data "aws_iam_policy_document" "iot_assume_role" {
  statement {
    sid     = "AllowTrustedIoTServiceAccounts"
    effect  = "Allow"
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [var.eks_oidc_provider_arn]
    }

    condition {
      test     = "StringEquals"
      variable = "${local.oidc_issuer_hostpath}:aud"
      values   = ["sts.amazonaws.com"]
    }

    condition {
      test     = "StringLike"
      variable = "${local.oidc_issuer_hostpath}:sub"
      values   = local.oidc_subjects.iot
    }
  }
}

resource "aws_iam_role" "application" {
  name               = "${var.name_prefix}-application-workload"
  assume_role_policy = data.aws_iam_policy_document.application_assume_role.json

  max_session_duration = 3600

  tags = {
    Component = "iam"
    Workload  = "application"
  }
}

resource "aws_iam_role" "iot" {
  name               = "${var.name_prefix}-iot-workload"
  assume_role_policy = data.aws_iam_policy_document.iot_assume_role.json

  max_session_duration = 3600

  tags = {
    Component = "iam"
    Workload  = "iot-ingestion"
  }
}

data "aws_iam_policy_document" "application_access" {
  statement {
    sid       = "ReadApplicationSecrets"
    effect    = "Allow"
    actions   = ["secretsmanager:GetSecretValue", "secretsmanager:DescribeSecret"]
    resources = ["arn:aws:secretsmanager:${var.aws_region}:${var.account_id}:secret:${var.name_prefix}/*"]
  }

  statement {
    sid       = "DecryptApplicationDataKeys"
    effect    = "Allow"
    actions   = ["kms:Decrypt", "kms:DescribeKey"]
    resources = ["*"]
    condition {
      test     = "StringEquals"
      variable = "kms:ViaService"
      values   = ["secretsmanager.${var.aws_region}.amazonaws.com"]
    }
  }
}

data "aws_iam_policy_document" "iot_access" {
  statement {
    sid       = "ReadIoTDeviceCredentials"
    effect    = "Allow"
    actions   = ["secretsmanager:GetSecretValue", "secretsmanager:DescribeSecret"]
    resources = ["arn:aws:secretsmanager:${var.aws_region}:${var.account_id}:secret:${var.name_prefix}/iot/*"]
  }

  statement {
    sid       = "WriteTelemetryObjects"
    effect    = "Allow"
    actions   = ["s3:PutObject", "s3:AbortMultipartUpload"]
    resources = ["arn:aws:s3:::${var.name_prefix}-*/*/telemetry/*"]
  }

  statement {
    sid       = "DecryptIoTSecrets"
    effect    = "Allow"
    actions   = ["kms:Decrypt", "kms:DescribeKey"]
    resources = ["*"]
    condition {
      test     = "StringEquals"
      variable = "kms:ViaService"
      values   = ["secretsmanager.${var.aws_region}.amazonaws.com"]
    }
  }
}

resource "aws_iam_role_policy" "application" {
  name   = "${var.name_prefix}-application-access"
  role   = aws_iam_role.application.id
  policy = data.aws_iam_policy_document.application_access.json
}

resource "aws_iam_role_policy" "iot" {
  name   = "${var.name_prefix}-iot-access"
  role   = aws_iam_role.iot.id
  policy = data.aws_iam_policy_document.iot_access.json
}

output "application_workload_role_arn" {
  description = "IAM role ARN for trusted application workloads."
  value       = aws_iam_role.application.arn
}

output "iot_workload_role_arn" {
  description = "IAM role ARN for trusted IoT ingestion workloads."
  value       = aws_iam_role.iot.arn
}
