# Personal AWS hosting

This configuration prepares `https://devopsworkshop26.hatchman76.com` in personal AWS account **736654693886**. Terraform owns the infrastructure, and the separate human-run deployment script publishes `src/`.

The site uses the private, encrypted, versioned S3 bucket `devopsworkshop26-736654693886` behind CloudFront Origin Access Control. CloudFront redirects HTTP to HTTPS, applies the AWS managed security headers policy and uses an ACM certificate in `us-east-1`. Route 53 provides IPv4 and IPv6 aliases. Only this CloudFront distribution can read S3 objects. Direct reads of historical object versions are also denied. The deployment role can list the bucket and publish content.

## Prerequisites

- Terraform **1.10 or later, below 2.0**, AWS CLI, Node.js and npm.
- Personal profile `hatchman76`, resolving to account **736654693886**. Never use an employer profile.
- The existing public `hatchman76.com` Route 53 zone and root-domain delegation.
- Existing `TerraformDeployRole` and private state bucket `hatchman76-terraform-state` in `us-east-1`.
- A privileged personal profile such as `hatchman76-bootstrap` if the optional permission bootstrap is needed.

The shared state bucket, deployment role and hosted zone are prerequisites. This project does not create them or take ownership of them. The workshop uses isolated state keys `devopsworkshop/terraform.tfstate` and `devopsworkshop/bootstrap.tfstate`, each with S3-native locking. Keep account guards enabled and use the default workspace.

## Local checks

These commands operate on local configuration and provider mocks. `init -backend=false` downloads provider plugins but does not read the remote backend. The tests never contact AWS.

```bash
for module in terraform terraform/bootstrap; do
  terraform -chdir="$module" init -backend=false
  terraform -chdir="$module" fmt -check
  terraform -chdir="$module" validate
  terraform -chdir="$module" test
done
node --test scripts/deploy.test.mjs
```

Keep both provider lock files in Git. Reinitialize with `init -reconfigure` before any account-backed plan after local-only initialization.

## Human deployment

Terraform apply, IAM changes and AWS content writes must run manually from a **human-only privileged terminal**. The complete command sequence is in [DEPLOYMENT.md](../DEPLOYMENT.md). The assistant may prepare and validate these files, but must not execute the deployment.

The optional [bootstrap](bootstrap/README.md) adds a workshop-specific customer managed policy to the existing deployment role. It does not modify the existing QCon inline policy. Review the bootstrap plan and the available managed-policy attachment quota before applying it.

After infrastructure creation, use the human-run script from the repository root:

```bash
AWS_PROFILE=hatchman76 ./scripts/deploy.sh
```

The script verifies the account, state outputs and deployed distribution before any write. It runs `npm run check`, uploads assets, publishes `index.html` last and invalidates CloudFront. `--delete` removes objects absent from `src/` within this workshop bucket only. S3 versioning retains prior object versions for 30 days. It does not automatically roll back content or infrastructure.

If the required Terraform version is outside `PATH`, set `WORKSHOP_TERRAFORM` to its executable path. The macOS system Terraform used for prior work may be older than 1.10.

## Inputs and limits

Defaults target this site and account. [terraform.tfvars.example](terraform.tfvars.example) documents the available inputs. The deployment script fixes the hostname, bucket, account and profile. Keep the main root, bootstrap permissions and deployment script aligned if the hostname or bucket changes.

The CloudFront cache key includes the optional `v` query parameter for asset versions. Browsers revalidate assets and CloudFront invalidation clears edge caches after publication. Certificate validation and distribution changes can take several minutes. An account-backed plan, IAM validation and live HTTPS verification remain required before the site can be considered deployed.

## References

- [AWS CloudFront Origin Access Control](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html)
- [AWS IAM policy quotas](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_iam-quotas.html)
- [Terraform S3 backend](https://developer.hashicorp.com/terraform/language/backend/s3)
