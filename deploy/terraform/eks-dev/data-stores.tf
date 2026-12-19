# Managed data stores in the data subnets, reachable only from the EKS nodes.
# Dev sizing: single-AZ, smallest instances. Production: Aurora Multi-AZ, Redis with a replica.

resource "aws_security_group" "postgres" {
  name        = "${var.name}-postgres"
  description = "Postgres: only from EKS nodes"
  vpc_id      = module.vpc.vpc_id
}

resource "aws_vpc_security_group_ingress_rule" "postgres_from_nodes" {
  security_group_id            = aws_security_group.postgres.id
  referenced_security_group_id = module.eks.node_security_group_id
  ip_protocol                  = "tcp"
  from_port                    = 5432
  to_port                      = 5432
}

resource "aws_db_instance" "postgres" {
  identifier     = var.name
  engine         = "postgres"
  engine_version = "16"
  instance_class = "db.t4g.micro"

  allocated_storage = 20
  storage_type      = "gp3"
  storage_encrypted = true # KMS at rest

  db_name  = "dkm"
  username = "dkm"
  # RDS generates the password and keeps it in Secrets Manager: it never appears in Terraform or Git
  manage_master_user_password = true

  db_subnet_group_name   = module.vpc.database_subnet_group_name
  vpc_security_group_ids = [aws_security_group.postgres.id]
  publicly_accessible    = false
  multi_az               = false

  backup_retention_period = 1
  apply_immediately       = true
  # Dev: let `terraform destroy` remove it without a final snapshot
  skip_final_snapshot = true
  deletion_protection = false
}

resource "aws_security_group" "redis" {
  name        = "${var.name}-redis"
  description = "Redis: only from EKS nodes"
  vpc_id      = module.vpc.vpc_id
}

resource "aws_vpc_security_group_ingress_rule" "redis_from_nodes" {
  security_group_id            = aws_security_group.redis.id
  referenced_security_group_id = module.eks.node_security_group_id
  ip_protocol                  = "tcp"
  from_port                    = 6379
  to_port                      = 6379
}

resource "aws_elasticache_replication_group" "redis" {
  replication_group_id = var.name
  description          = "DKM sessions and sign-in lockouts"
  engine               = "redis"
  engine_version       = "7.1"
  node_type            = "cache.t4g.micro"
  num_cache_clusters   = 1
  port                 = 6379

  subnet_group_name  = module.vpc.elasticache_subnet_group_name
  security_group_ids = [aws_security_group.redis.id]

  at_rest_encryption_enabled = true
  transit_encryption_enabled = true # the app connects with rediss://
  apply_immediately          = true
}

# Seed users' passwords. Terraform creates the empty secret; you put the value in from .env (see README).
resource "aws_secretsmanager_secret" "seed" {
  name                    = "${var.name}/seed"
  description             = "SEED_CLIENT_PASSWORD and SEED_ADMIN_PASSWORD for the dev seed job"
  recovery_window_in_days = 0 # dev: delete at once on destroy, so the name can be reused
}
