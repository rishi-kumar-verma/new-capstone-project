import { UserRole } from '../store/useBrokerFlowStore';

export type TabId =
  | 'dashboard'
  | 'properties'
  | 'transactions'
  | 'compliance'
  | 'partners'
  | 'commissions'
  | 'backoffice'
  | 'admin';

export interface RoleWorkspaceConfig {
  role: UserRole;
  title: string;
  subtitle: string;
  badgeColor: string;
  allowedTabs: TabId[];
  canCreateTransaction: boolean;
  canApproveCompliance: boolean;
  canCalculateCommission: boolean;
  canApprovePayout: boolean;
  canManagePartners: boolean;
  canManageAgents: boolean;
  canManageProperties: boolean;
}

export const ROLE_WORKSPACES: Record<UserRole, RoleWorkspaceConfig> = {
  'Transaction Coordinator': {
    role: 'Transaction Coordinator',
    title: 'Transaction Coordination Workspace',
    subtitle: 'Manage accepted offers, milestone timelines, partner SLAs, and closing readiness.',
    badgeColor: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
    allowedTabs: ['dashboard', 'transactions', 'partners', 'compliance'],
    canCreateTransaction: true,
    canApproveCompliance: false,
    canCalculateCommission: false,
    canApprovePayout: false,
    canManagePartners: true,
    canManageAgents: false,
    canManageProperties: false,
  },
  'Compliance Broker': {
    role: 'Compliance Broker',
    title: 'Broker Compliance & Audit Workspace',
    subtitle: 'Review transaction checklists, verify e-signatures, approve/reject deals, and inspect immutable audit logs.',
    badgeColor: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    allowedTabs: ['dashboard', 'compliance', 'transactions'],
    canCreateTransaction: false,
    canApproveCompliance: true,
    canCalculateCommission: false,
    canApprovePayout: false,
    canManagePartners: false,
    canManageAgents: false,
    canManageProperties: false,
  },
  'Finance User': {
    role: 'Finance User',
    title: 'Finance, Commission & Payout Workspace',
    subtitle: 'Configure split plans, run integer-cent commission math, and execute maker-checker payout approvals.',
    badgeColor: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    allowedTabs: ['dashboard', 'commissions', 'transactions'],
    canCreateTransaction: false,
    canApproveCompliance: false,
    canCalculateCommission: true,
    canApprovePayout: true,
    canManagePartners: false,
    canManageAgents: false,
    canManageProperties: false,
  },
  'Office Manager': {
    role: 'Office Manager',
    title: 'Office & Agent Operations Workspace',
    subtitle: 'Onboard agents, monitor state license expirations, oversee offices, and export operational reports.',
    badgeColor: 'bg-purple-500/20 text-purple-200 border-purple-400/40',
    allowedTabs: ['dashboard', 'backoffice', 'transactions'],
    canCreateTransaction: false,
    canApproveCompliance: false,
    canCalculateCommission: false,
    canApprovePayout: false,
    canManagePartners: false,
    canManageAgents: true,
    canManageProperties: false,
  },
  'Managing Broker': {
    role: 'Managing Broker',
    title: 'Managing Broker Governance Workspace',
    subtitle: 'Executive oversight across brokerage volume, compliance governance, payouts, and office performance.',
    badgeColor: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40',
    allowedTabs: ['dashboard', 'transactions', 'compliance', 'commissions', 'backoffice'],
    canCreateTransaction: true,
    canApproveCompliance: true,
    canCalculateCommission: true,
    canApprovePayout: true,
    canManagePartners: true,
    canManageAgents: true,
    canManageProperties: true,
  },
  Agent: {
    role: 'Agent',
    title: 'Agent Listing & Deal Portal',
    subtitle: 'Register properties, publish listings, track buyer offers, sign documents, and view estimated payouts.',
    badgeColor: 'bg-teal-500/20 text-teal-200 border-teal-400/40',
    allowedTabs: ['dashboard', 'properties', 'compliance', 'commissions'],
    canCreateTransaction: false,
    canApproveCompliance: false,
    canCalculateCommission: false,
    canApprovePayout: false,
    canManagePartners: false,
    canManageAgents: false,
    canManageProperties: true,
  },
  Administrator: {
    role: 'Administrator',
    title: 'Platform Administration & Telemetry',
    subtitle: 'Full system access, RBAC policy matrix, microservice health, and user directory management.',
    badgeColor: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
    allowedTabs: ['dashboard', 'admin', 'properties', 'transactions', 'compliance', 'partners', 'commissions', 'backoffice'],
    canCreateTransaction: true,
    canApproveCompliance: true,
    canCalculateCommission: true,
    canApprovePayout: true,
    canManagePartners: true,
    canManageAgents: true,
    canManageProperties: true,
  },
};
