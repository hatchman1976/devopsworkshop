# Human-run deployment

The deployment targets **https://devopsworkshop26.hatchman76.com**, in personal AWS account **736654693886**. The private origin is `devopsworkshop26-736654693886`.

The commands below are for a **human-only privileged terminal**. The assistant must not execute Terraform applies, IAM changes, S3 uploads or CloudFront invalidations. Use the personal profiles shown below and retain the provider and backend account guards.

## 1. Review the source locally

From the repository root:

```bash
npm run check
node --test scripts/deploy.test.mjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory src
```

Open [the local deck](http://127.0.0.1:8000/) and review the presentation. Stop the local server before continuing if it occupies the terminal. Terraform **>=1.10 and <2.0** is required; adjust `PATH` or use a matching executable for every Terraform command.

## 2. Install permissions if required

This optional bootstrap creates and attaches a workshop-specific managed policy to the existing `TerraformDeployRole`. It needs an existing public hosted zone and state bucket. Check that `Account` is **736654693886** before proceeding.

```bash
export AWS_PROFILE=hatchman76-bootstrap
aws sts get-caller-identity
terraform -chdir=terraform/bootstrap init -reconfigure
terraform -chdir=terraform/bootstrap fmt -check
terraform -chdir=terraform/bootstrap validate
terraform -chdir=terraform/bootstrap plan -out=devopsworkshop-bootstrap.tfplan
terraform -chdir=terraform/bootstrap show devopsworkshop-bootstrap.tfplan
```

Review that the plan creates only `DevOpsWorkshopDeployPermissions` and its attachment to the intended existing role, then apply it manually:

```bash
terraform -chdir=terraform/bootstrap apply devopsworkshop-bootstrap.tfplan
```

Do not apply the bootstrap if the same policy is already managed elsewhere. The account owner can instead install equivalent reviewed permissions. Existing QCon permissions alone are scoped to the QCon site and state, so must not be assumed sufficient.

## 3. Create the workshop hosting

Check the account again after selecting the normal deployment profile:

```bash
export AWS_PROFILE=hatchman76
aws sts get-caller-identity
terraform -chdir=terraform init -reconfigure
terraform -chdir=terraform fmt -check
terraform -chdir=terraform validate
terraform -chdir=terraform plan -out=devopsworkshop.tfplan
terraform -chdir=terraform show devopsworkshop.tfplan
```

The reviewed plan should target only this workshop's bucket, CloudFront resources, certificate and DNS records. If the existing workshop state records a bucket or DNS name from an earlier deployment, review the migration before applying a plan that replaces those resources. Apply the saved plan manually:

```bash
terraform -chdir=terraform apply devopsworkshop.tfplan
```

ACM DNS validation and CloudFront deployment can take several minutes. This apply creates hosting infrastructure. It does not upload presentation files.

## 4. Publish the presentation

From the repository root, retaining the initialized main Terraform state:

```bash
AWS_PROFILE=hatchman76 ./scripts/deploy.sh
```

If Terraform is outside `PATH`, use its full path:

```bash
AWS_PROFILE=hatchman76 WORKSHOP_TERRAFORM=/absolute/path/to/terraform ./scripts/deploy.sh
```

The script fails before writes when the profile, account, state outputs, distribution, hostname or origin do not match the workshop. It requires the CloudFront distribution to report `Deployed`, publishes assets first and `index.html` last, then submits an invalidation. Its sync removes obsolete files only in `devopsworkshop26-736654693886`.

## 5. Verify HTTPS and navigation

Once invalidation completes, open [the workshop](https://devopsworkshop26.hatchman76.com/). Confirm the opening slide, local images and fonts, left/right navigation, speaker notes and a late slide. Check the certificate hostname and browser console for failed requests. The first request below should redirect to HTTPS. The second should return `403`.

```bash
curl -IsS http://devopsworkshop26.hatchman76.com/
curl -IsS https://devopsworkshop26-736654693886.s3.us-east-1.amazonaws.com/index.html
```

For future content updates, repeat local source checks and visual review, then run the human publication script. Terraform changes require a fresh reviewed plan. Keep plans, state, `.terraform/`, credentials and local `.tfvars` files out of Git.
