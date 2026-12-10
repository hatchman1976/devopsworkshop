variable "personal_aws_account_id" {
  description = "Approved project AWS account. Used as a fail-closed provider guard."
  type        = string
  default     = "736654693886"

  validation {
    condition     = var.personal_aws_account_id == "736654693886"
    error_message = "This personal project is restricted to AWS account 736654693886."
  }
}

variable "aws_region" {
  description = "AWS region for the S3 content bucket"
  type        = string
  default     = "us-east-1"
}

variable "domain_name" {
  description = "Fully qualified domain name for the presentation"
  type        = string
  default     = "devopsworkshop26.hatchman76.com"
}

variable "content_bucket_name" {
  description = "Dot-free S3 bucket name for the HTTPS origin"
  type        = string
  default     = "devopsworkshop26-736654693886"

  validation {
    condition     = can(regex("^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$", var.content_bucket_name))
    error_message = "content_bucket_name must contain 3–63 lowercase letters, digits or hyphens and start and end with a letter or digit."
  }
}

variable "root_domain" {
  description = "Public Route 53 hosted-zone name"
  type        = string
  default     = "hatchman76.com"
}

variable "cloudfront_price_class" {
  description = "CloudFront edge-location price class"
  type        = string
  default     = "PriceClass_100"

  validation {
    condition = contains([
      "PriceClass_100",
      "PriceClass_200",
      "PriceClass_All",
    ], var.cloudfront_price_class)
    error_message = "cloudfront_price_class must be PriceClass_100, PriceClass_200, or PriceClass_All."
  }
}
