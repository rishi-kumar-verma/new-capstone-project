terraform {
  required_version = ">= 1.6.0"
}

variable "environment" {
  type    = string
  default = "local"
}

variable "namespace" {
  type    = string
  default = "brokerflow-nexus"
}

output "brokerflow_deployment_summary" {
  value = {
    environment = var.environment
    namespace   = var.namespace
    stack       = "Zero-Java Polyglot (Go, Node.js, Python FastAPI, React 19)"
  }
}
