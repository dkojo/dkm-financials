# DKM Financials: dev environment on Amazon EKS.
# Learning/demo stack: state stays local and everything is removed with `terraform destroy`
# (see deploy/eks/README.md for the teardown order). Production would keep state in S3 with locking.

terraform {
  required_version = ">= 1.12"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.75"
    }
  }
}

provider "aws" {
  region = var.region

  # Every resource gets these tags, so the bill and the console show what belongs to this stack
  default_tags {
    tags = {
      Project     = "dkm-financials"
      Environment = "dev"
      ManagedBy   = "terraform"
    }
  }
}

variable "region" {
  type    = string
  default = "us-east-1"
}

variable "name" {
  description = "Prefix for every resource name"
  type        = string
  default     = "dkm-dev"
}

variable "domain" {
  description = "Existing Route 53 hosted zone"
  type        = string
  default     = "dkmtechconsultancy.com"
}

variable "app_host" {
  description = "Public site; admin lives at admin.<app_host>"
  type        = string
  default     = "financials.dkmtechconsultancy.com"
}

variable "admin_cidrs" {
  description = "Who may reach the Kubernetes API endpoint (your public IP /32). Set in terraform.tfvars."
  type        = list(string)
}

variable "github_repo" {
  description = "Only this repo's main branch may push images"
  type        = string
  default     = "dkojo/dkm-financials"
}

data "aws_availability_zones" "available" {
  state = "available"
}

data "aws_caller_identity" "current" {}

locals {
  azs = slice(data.aws_availability_zones.available.names, 0, 3)
}
