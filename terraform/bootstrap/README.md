# Optional deployment permissions

This Terraform root creates the customer managed policy `DevOpsWorkshopDeployPermissions` and attaches it to the existing personal-account `TerraformDeployRole`. It grants workshop-scoped hosting, publication and main-state permissions. It does not create the role, hosted zone or state bucket, and does not change existing QCon policies.

A customer managed policy avoids consuming the existing role's aggregate inline-policy character allowance. The mock tests check the 6,144-character managed-policy limit, workshop state isolation, DNS record restrictions and creation tags. A human must still review effective permissions, attachment quota, permission boundaries and the account-backed plan.

Run only from a human-only privileged terminal with profile `hatchman76-bootstrap` in personal account **736654693886**. The bootstrap identity must already have access to its own state key and permission to create and attach this managed policy. The resulting policy grants the main deployment role access only to `devopsworkshop/terraform.tfstate` and its lock file, not the bootstrap state.

See [DEPLOYMENT.md](../../DEPLOYMENT.md) for the complete ordered commands. Skip this root only if equivalent workshop permissions have already been installed and verified by the account owner. Do not apply this root over an independently managed policy of the same name.
