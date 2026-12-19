# VPC across 3 AZs and the EKS cluster.

module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "~> 6.9"

  name = var.name
  cidr = "10.40.0.0/16"
  azs  = local.azs

  public_subnets      = ["10.40.0.0/24", "10.40.1.0/24", "10.40.2.0/24"]    # ALB, NAT
  private_subnets     = ["10.40.16.0/20", "10.40.32.0/20", "10.40.48.0/20"] # EKS nodes and pods
  database_subnets    = ["10.40.100.0/24", "10.40.101.0/24", "10.40.102.0/24"]
  elasticache_subnets = ["10.40.110.0/24", "10.40.111.0/24", "10.40.112.0/24"]

  # Data subnets get no route to the internet at all
  create_database_subnet_group           = true
  create_database_subnet_route_table     = true
  create_database_internet_gateway_route = false
  create_database_nat_gateway_route      = false
  create_elasticache_subnet_group        = true

  # Cost: ONE NAT gateway for dev. Production: one per AZ (single_nat_gateway = false).
  enable_nat_gateway = true
  single_nat_gateway = true

  enable_dns_hostnames = true
  enable_dns_support   = true

  # The AWS Load Balancer Controller finds subnets by these tags
  public_subnet_tags  = { "kubernetes.io/role/elb" = 1 }
  private_subnet_tags = { "kubernetes.io/role/internal-elb" = 1 }
}

module "eks" {
  source  = "terraform-aws-modules/eks/aws"
  version = "~> 21.30"

  name               = var.name
  kubernetes_version = "1.37"

  # API endpoint: public, but only from your IP. Nodes talk to it privately.
  endpoint_public_access       = true
  endpoint_public_access_cidrs = var.admin_cidrs
  endpoint_private_access      = true

  # Whoever runs terraform (you) becomes cluster admin through an EKS access entry
  enable_cluster_creator_admin_permissions = true

  vpc_id     = module.vpc.vpc_id
  subnet_ids = module.vpc.private_subnets

  addons = {
    vpc-cni = {
      before_compute = true
      most_recent    = true
      # Enforce Kubernetes NetworkPolicies (the API is only reachable from web/admin pods)
      configuration_values = jsonencode({ enableNetworkPolicy = "true" })
    }
    kube-proxy = { most_recent = true }
    coredns    = { most_recent = true }
    # Lets pods get IAM roles (Pod Identity): LB controller, ExternalDNS, External Secrets
    eks-pod-identity-agent = {
      before_compute = true
      most_recent    = true
    }
    metrics-server = { most_recent = true } # kubectl top, HPA
  }

  eks_managed_node_groups = {
    default = {
      ami_type = "AL2023_x86_64_STANDARD"
      # Spot: ~70% cheaper. Several types so AWS can always find capacity.
      capacity_type  = "SPOT"
      instance_types = ["t3.large", "t3a.large", "m5.large", "m5a.large"]

      min_size     = 2
      desired_size = 2
      max_size     = 3
    }
  }
}
