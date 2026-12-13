// Shared RBAC policy matrix for BrokerFlow Nexus API Gateway

export const ROLE_PERMISSIONS = {
  Administrator: ['*'],
  'Managing Broker': ['*'],
  'Transaction Coordinator': [
    'transactions:read', 'transactions:write', 'milestones:write',
    'properties:read', 'listings:read', 'offers:read',
    'documents:read', 'documents:write', 'checklists:read', 'checklists:write',
    'audit:read', 'partners:read', 'partners:write', 'backoffice:read', 'commissions:read'
  ],
  'Compliance Broker': [
    'transactions:read', 'documents:read', 'documents:write',
    'checklists:read', 'checklists:write', 'reviews:write', 'audit:read', 'backoffice:read'
  ],
  'Finance User': [
    'transactions:read', 'commissions:read', 'commissions:write', 'payouts:approve', 'audit:read', 'backoffice:read'
  ],
  'Office Manager': [
    'backoffice:read', 'backoffice:write', 'transactions:read', 'properties:read', 'commissions:read', 'audit:read'
  ],
  Agent: [
    'properties:read', 'properties:write', 'listings:write', 'offers:write',
    'transactions:read', 'documents:read', 'documents:write', 'commissions:read', 'audit:read'
  ]
};

export function hasPermission(role, permission) {
  if (!role) return false;
  const perms = ROLE_PERMISSIONS[role] || [];
  return perms.includes('*') || perms.includes(permission);
}
