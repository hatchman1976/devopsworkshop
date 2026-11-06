output "aws_account_id" {
  description = "AWS account selected by the provider"
  value       = data.aws_caller_identity.current.account_id
}

output "deploy_role_arn" {
  description = "Existing deploy role receiving the Workshop policy"
  value       = data.aws_iam_role.deploy.arn
}

output "managed_policy_arn" {
  description = "Workshop-specific managed policy attached to the existing role"
  value       = aws_iam_policy.devopsworkshop.arn
}
