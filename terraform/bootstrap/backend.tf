terraform {
  backend "s3" {
    bucket               = "hatchman76-terraform-state"
    key                  = "devopsworkshop/bootstrap.tfstate"
    region               = "us-east-1"
    encrypt              = true
    use_lockfile         = true
    allowed_account_ids  = ["736654693886"]
    workspace_key_prefix = "devopsworkshop/bootstrap-workspaces"
  }
}
