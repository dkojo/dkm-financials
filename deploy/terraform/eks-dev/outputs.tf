output "kubeconfig_command" {
  value = "aws eks update-kubeconfig --region ${var.region} --name ${module.eks.cluster_name} --alias dkm-eks"
}

output "cluster_name" {
  value = module.eks.cluster_name
}

output "vpc_id" {
  value = module.vpc.vpc_id
}

output "ecr_registry" {
  value = "${data.aws_caller_identity.current.account_id}.dkr.ecr.${var.region}.amazonaws.com"
}

output "github_role_arn" {
  description = "Set as the AWS_ROLE_ARN repository variable in GitHub"
  value       = aws_iam_role.github_ecr_push.arn
}

output "postgres_host" {
  value = aws_db_instance.postgres.address
}

output "postgres_secret_arn" {
  description = "RDS-managed secret holding the database username and password"
  value       = aws_db_instance.postgres.master_user_secret[0].secret_arn
}

output "redis_url" {
  value = "rediss://${aws_elasticache_replication_group.redis.primary_endpoint_address}:6379"
}

output "seed_secret_name" {
  value = aws_secretsmanager_secret.seed.name
}

output "site_urls" {
  value = ["https://${var.app_host}", "https://admin.${var.app_host}"]
}
