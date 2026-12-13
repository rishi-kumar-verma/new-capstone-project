import { create } from 'zustand';
import { ROLE_WORKSPACES } from '../config/roleWorkspaces';

export type UserRole =
  | 'Transaction Coordinator'
  | 'Compliance Broker'
  | 'Finance User'
  | 'Office Manager'
  | 'Managing Broker'
  | 'Agent'
  | 'Administrator';

export interface AuthUser {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  roleName: UserRole;
  officeId?: string;
}

export interface PropertyItem {
  id: string;
  mlsNumber: string;
  streetAddress: string;
  city: string;
  state: string;
  postalCode?: string;
  propertyType?: string;
  bedrooms?: number;
  bathrooms?: number;
  squareFeet?: number;
  listingPrice: number;
  status: string;
}

export interface OfferItem {
  id: string;
  propertyId: string;
  streetAddress: string;
  buyerName: string;
  offerAmount: number;
  status: string;
  submittedAt?: string;
}

export interface MilestoneItem {
  id: string;
  transactionId: string;
  milestoneType: string;
  dueDate: string;
  status: string;
  notes?: string;
}

export interface TransactionItem {
  id: string;
  transactionNumber: string;
  propertyAddress?: string;
  acceptedOfferAmount: number;
  contractDate?: string;
  targetCloseDate: string;
  status: string;
}

export interface DocumentItem {
  id: string;
  transactionId: string;
  documentType: string;
  version: number;
  fileName: string;
  checksum: string;
  esignStatus: string;
  createdAt?: string;
}

export interface ChecklistItem {
  id: string;
  transactionId: string;
  itemName: string;
  required: boolean;
  completed: boolean;
}

export interface ReviewItem {
  id: string;
  transactionId: string;
  reviewStatus: string;
  comments: string;
  reviewedAt: string;
}

export interface PartnerTaskItem {
  id: string;
  transactionId: string;
  providerType: string;
  providerName: string;
  status: string;
  assignedAt?: string;
}

export interface CommissionPlanItem {
  id: string;
  planName: string;
  brokerageSplit: number;
  agentSplit: number;
  teamSplit: number;
  capAmount: number;
}

export interface PayoutItem {
  id: string;
  calculationId: string;
  transactionId?: string;
  planName?: string;
  grossCommission?: number;
  brokerageAmount?: number;
  teamAmount?: number;
  recipientId: string;
  recipientName?: string;
  amount: number;
  approvalStatus: string;
  requestedBy?: string;
  payoutReference: string;
}

export interface OfficeItem {
  id: string;
  officeCode: string;
  name: string;
  region: string;
  status: string;
}

export interface AgentItem {
  id: string;
  officeId: string;
  officeName?: string;
  firstName: string;
  lastName: string;
  email: string;
  hireDate: string;
  status: string;
}

export interface LicenseItem {
  id: string;
  agentId: string;
  licenseNumber: string;
  stateCode: string;
  expirationDate: string;
  status: string;
}

export interface AuditItem {
  id: string;
  transactionId: string;
  actorId: string;
  eventType: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface ServiceHealthItem {
  service: string;
  url: string;
  status: string;
  code: number;
}

export interface ApiLogEntry {
  id: string;
  method: string;
  path: string;
  status: number;
  durationMs: number;
  correlationId: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface RegisterPayload {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
  roleName: UserRole;
  officeId: string;
}

interface BrokerFlowState {
  authUser: AuthUser | null;
  accessToken: string | null;
  authLoading: boolean;
  authError: string | null;
  hydrating: boolean;
  activeTab: string;
  selectedTxId: string | null;
  sidebarCollapsed: boolean;
  chaosFailureRate: number;
  properties: PropertyItem[];
  offers: OfferItem[];
  transactions: TransactionItem[];
  milestones: MilestoneItem[];
  documents: DocumentItem[];
  checklists: ChecklistItem[];
  reviews: ReviewItem[];
  partnerTasks: PartnerTaskItem[];
  plans: CommissionPlanItem[];
  payouts: PayoutItem[];
  offices: OfficeItem[];
  agents: AgentItem[];
  licenses: LicenseItem[];
  users: AuthUser[];
  auditEvents: AuditItem[];
  serviceHealth: ServiceHealthItem[];
  apiLogs: ApiLogEntry[];
  toasts: ToastMessage[];
  login: (email: string, password: string) => Promise<boolean>;
  register: (payload: RegisterPayload) => Promise<boolean>;
  logout: () => void;
  clearAuthError: () => void;
  setTab: (tab: string) => void;
  setSelectedTxId: (txId: string | null) => void;
  toggleSidebar: () => void;
  pushToast: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;
  hydrateWorkspace: () => Promise<void>;
  apiRequest: <T = any>(path: string, options?: RequestInit) => Promise<{ ok: boolean; status: number; data?: T; error?: string }>;
  setChaosFailureRate: (rate: number) => Promise<void>;
  registerProperty: (payload: { streetAddress: string; city: string; state: string; propertyType: string; bedrooms: number; bathrooms: number; squareFeet: number; listingPrice: number }) => Promise<string | null>;
  submitOffer: (propertyId: string, buyerName: string, offerAmount: number) => Promise<string | null>;
  acceptOffer: (offerId: string) => Promise<string | null>;
  createTransaction: (propertyAddress: string, offerAmount: number, targetCloseDate: string) => Promise<string | null>;
  updateMilestone: (id: string, status: string, notes?: string) => Promise<string | null>;
  closeTransaction: (txId: string) => Promise<{ ok: boolean; error?: string }>;
  uploadDocument: (txId: string, documentType: string, fileName: string, checksum?: string) => Promise<string | null>;
  signDocument: (docId: string) => Promise<string | null>;
  completeChecklistItem: (itemId: string) => Promise<string | null>;
  reviewTransactionCompliance: (txId: string, decision: 'APPROVED' | 'REVISION_REQUESTED', comments?: string) => Promise<{ ok: boolean; error?: string }>;
  assignPartner: (txId: string, providerType: string, providerName: string) => Promise<string | null>;
  completePartnerTask: (taskId: string) => Promise<{ ok: boolean; error?: string }>;
  calculateAndQueuePayout: (txId: string, planId: string, grossCommission: number, capRemaining?: number, deductions?: number, recipientName?: string) => Promise<string | null>;
  approvePayout: (payoutId: string) => Promise<{ ok: boolean; error?: string }>;
  onboardAgent: (firstName: string, lastName: string, email: string, licenseNumber: string, stateCode: string, officeId?: string) => Promise<string | null>;
  registerLicense: (agentId: string, licenseNumber: string, stateCode: string, expirationDate: string) => Promise<string | null>;
}

const loadSavedAuth = (): { authUser: AuthUser | null; accessToken: string | null } => {
  try {
    const token = sessionStorage.getItem('bf_token');
    const rawUser = sessionStorage.getItem('bf_user');
    if (token && rawUser) return { accessToken: token, authUser: JSON.parse(rawUser) };
  } catch { /* ignore */ }
  return { authUser: null, accessToken: null };
};

const saved = loadSavedAuth();

export const useBrokerFlowStore = create<BrokerFlowState>((set, get) => ({
  authUser: saved.authUser,
  accessToken: saved.accessToken,
  authLoading: false,
  authError: null,
  hydrating: false,
  activeTab: 'dashboard',
  selectedTxId: null,
  sidebarCollapsed: false,
  chaosFailureRate: 0,
  properties: [],
  offers: [],
  transactions: [],
  milestones: [],
  documents: [],
  checklists: [],
  reviews: [],
  partnerTasks: [],
  plans: [],
  payouts: [],
  offices: [],
  agents: [],
  licenses: [],
  users: [],
  auditEvents: [],
  serviceHealth: [],
  apiLogs: [],
  toasts: [],

  clearAuthError: () => set({ authError: null }),
  setTab: (activeTab) => set({ activeTab }),
  setSelectedTxId: (selectedTxId) => set({ selectedTxId }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  pushToast: (type, message) => {
    const id = crypto.randomUUID();
    set((s) => ({ toasts: [...s.toasts, { id, type, message }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4500);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  apiRequest: async (path, options = {}) => {
    const started = performance.now();
    const token = get().accessToken;
    const isAdmin = get().authUser?.roleName === 'Administrator';
    const correlationId = crypto.randomUUID();
    const method = (options.method || 'GET').toUpperCase();

    try {
      const res = await fetch(path, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          'X-Correlation-Id': correlationId,
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(options.headers || {}),
        },
      });
      const durationMs = Math.round(performance.now() - started);
      const data = await res.json().catch(() => ({}));

      if (isAdmin) {
        set((s) => ({
          apiLogs: [
            { id: crypto.randomUUID(), method, path, status: res.status, durationMs, correlationId },
            ...s.apiLogs.slice(0, 24),
          ],
        }));
      }

      if (res.status === 401 && path !== '/api/v3/auth/login') {
        get().logout();
      }
      if (!res.ok) {
        return { ok: false, status: res.status, data, error: data.error || data.detail || `HTTP ${res.status}` };
      }
      return { ok: true, status: res.status, data };
    } catch (err: any) {
      return { ok: false, status: 503, error: err?.message || 'Network error' };
    }
  },

  login: async (email, password) => {
    set({ authLoading: true, authError: null });
    const res = await get().apiRequest('/api/v3/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok || !res.data?.accessToken) {
      set({ authLoading: false, authError: res.error || 'Login failed' });
      return false;
    }
    sessionStorage.setItem('bf_token', res.data.accessToken);
    sessionStorage.setItem('bf_user', JSON.stringify(res.data.user));
    set({ authUser: res.data.user, accessToken: res.data.accessToken, authLoading: false, authError: null, activeTab: 'dashboard', apiLogs: [] });
    await get().hydrateWorkspace();
    return true;
  },

  register: async (payload) => {
    set({ authLoading: true, authError: null });
    const res = await get().apiRequest('/api/v3/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok || !res.data?.accessToken) {
      set({ authLoading: false, authError: res.error || 'Registration failed' });
      return false;
    }
    sessionStorage.setItem('bf_token', res.data.accessToken);
    sessionStorage.setItem('bf_user', JSON.stringify(res.data.user));
    set({ authUser: res.data.user, accessToken: res.data.accessToken, authLoading: false, authError: null, activeTab: 'dashboard', apiLogs: [] });
    await get().hydrateWorkspace();
    return true;
  },

  logout: () => {
    sessionStorage.removeItem('bf_token');
    sessionStorage.removeItem('bf_user');
    set({ authUser: null, accessToken: null, authError: null, activeTab: 'dashboard', selectedTxId: null, apiLogs: [] });
  },

  hydrateWorkspace: async () => {
    const user = get().authUser;
    if (!user) return;
    set({ hydrating: true });
    const ws = ROLE_WORKSPACES[user.roleName];
    const req = get().apiRequest;

    const tasks: Promise<void>[] = [];
    const safeFetch = (path: string, setter: (data: any) => void) =>
      req(path).then((r) => {
        if (r.ok && r.data) setter(r.data);
      });

    tasks.push(safeFetch('/api/v3/transactions', (d) => set({ transactions: d.items || [] })));
    tasks.push(safeFetch('/api/v3/milestones', (d) => set({ milestones: d.items || [] })));
    tasks.push(safeFetch('/api/v3/audit-events', (d) => set({ auditEvents: d.items || [] })));
    tasks.push(safeFetch('/api/v3/offices', (d) => set({ offices: d.items || [] })));
    tasks.push(safeFetch('/api/v3/agents', (d) => set({ agents: d.items || [] })));
    tasks.push(safeFetch('/api/v3/licenses', (d) => set({ licenses: d.items || [] })));

    if (ws.allowedTabs.includes('properties') || ws.allowedTabs.includes('transactions')) {
      tasks.push(safeFetch('/api/v3/properties', (d) => set({ properties: d.items || [] })));
      tasks.push(safeFetch('/api/v3/offers', (d) => set({ offers: d.items || [] })));
    }
    if (ws.allowedTabs.includes('compliance') || ws.allowedTabs.includes('dashboard')) {
      tasks.push(safeFetch('/api/v3/documents', (d) => set({ documents: d.items || [] })));
      tasks.push(safeFetch('/api/v3/checklists', (d) => set({ checklists: d.items || [] })));
      tasks.push(safeFetch('/api/v3/reviews', (d) => set({ reviews: d.items || [] })));
    }
    if (ws.allowedTabs.includes('partners') || user.roleName === 'Transaction Coordinator' || ws.allowedTabs.includes('transactions')) {
      tasks.push(safeFetch('/api/v3/tasks', (d) => set({ partnerTasks: d.items || [] })));
    }
    if (ws.allowedTabs.includes('commissions') || user.roleName === 'Finance User') {
      tasks.push(safeFetch('/api/v3/plans', (d) => set({ plans: d.items || [] })));
      tasks.push(safeFetch('/api/v3/payouts', (d) => set({ payouts: d.items || [] })));
    }
    if (user.roleName === 'Administrator') {
      tasks.push(safeFetch('/api/v3/users', (d) => set({ users: d.items || [] })));
      tasks.push(safeFetch('/api/v3/health/services', (d) => set({ serviceHealth: d.items || [] })));
    }

    await Promise.all(tasks);
    set({ hydrating: false });
  },

  setChaosFailureRate: async (rate) => {
    set({ chaosFailureRate: rate });
    const res = await get().apiRequest('/api/v3/chaos', {
      method: 'POST',
      body: JSON.stringify({ latencyMs: rate > 0 ? 150 : 0, failureRate: rate }),
    });
    if (res.ok) get().pushToast('info', `Chaos failure rate set to ${Math.round(rate * 100)}%`);
  },

  registerProperty: async (payload) => {
    const res = await get().apiRequest('/api/v3/properties', { method: 'POST', body: JSON.stringify(payload) });
    if (!res.ok) {
      get().pushToast('error', res.error || 'Failed to register property');
      return res.error || 'Failed';
    }
    get().pushToast('success', `Published ${res.data.mlsNumber} (${res.data.streetAddress})`);
    await get().hydrateWorkspace();
    return null;
  },

  submitOffer: async (propertyId, buyerName, offerAmount) => {
    const res = await get().apiRequest('/api/v3/offers', {
      method: 'POST',
      body: JSON.stringify({ propertyId, buyerName, offerAmount }),
    });
    if (!res.ok) {
      get().pushToast('error', res.error || 'Failed to submit offer');
      return res.error || 'Failed';
    }
    get().pushToast('success', `Offer of $${offerAmount.toLocaleString()} submitted by ${buyerName}`);
    await get().hydrateWorkspace();
    return null;
  },

  acceptOffer: async (offerId) => {
    const res = await get().apiRequest(`/api/v3/offers/${offerId}/accept`, { method: 'POST', body: '{}' });
    if (!res.ok) {
      get().pushToast('error', res.error || 'Failed to accept offer');
      return res.error || 'Failed';
    }
    const offer = res.data;
    await get().createTransaction(offer.streetAddress || 'Accepted Offer Deal', offer.offerAmount, '2027-02-20');
    return null;
  },

  createTransaction: async (propertyAddress, offerAmount, targetCloseDate) => {
    const res = await get().apiRequest('/api/v3/transactions', {
      method: 'POST',
      body: JSON.stringify({
        propertyId: crypto.randomUUID(),
        listingId: crypto.randomUUID(),
        coordinatorId: get().authUser?.id,
        officeId: get().authUser?.officeId || '33333333-3333-3333-3333-333333333301',
        propertyAddress,
        acceptedOfferAmount: offerAmount,
        targetCloseDate,
      }),
    });
    if (!res.ok) {
      get().pushToast('error', res.error || 'Failed to create transaction');
      return res.error || 'Failed';
    }
    get().pushToast('success', `Opened ${res.data.transaction.transactionNumber} with default milestones`);
    await get().hydrateWorkspace();
    return null;
  },

  updateMilestone: async (id, status, notes) => {
    const res = await get().apiRequest(`/api/v3/milestones/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes }),
    });
    if (!res.ok) {
      get().pushToast('error', res.error || 'Milestone update failed');
      return res.error || 'Failed';
    }
    get().pushToast('success', `Milestone marked ${status}`);
    await get().hydrateWorkspace();
    return null;
  },

  closeTransaction: async (txId) => {
    const res = await get().apiRequest(`/api/v3/transactions/${txId}/close`, { method: 'POST', body: '{}' });
    if (!res.ok) {
      get().pushToast('error', res.error || 'Cannot close transaction');
      return { ok: false, error: res.error };
    }
    get().pushToast('success', 'Transaction closed cleanly!');
    await get().hydrateWorkspace();
    return { ok: true };
  },

  uploadDocument: async (txId, documentType, fileName, checksum) => {
    const res = await get().apiRequest('/api/v3/documents', {
      method: 'POST',
      body: JSON.stringify({ transactionId: txId, documentType, fileName, checksum, uploadedBy: get().authUser?.id }),
    });
    if (!res.ok) {
      get().pushToast('error', res.error || 'Upload failed');
      return res.error || 'Failed';
    }
    get().pushToast('success', `Uploaded ${fileName} (v${res.data.version})`);
    await get().hydrateWorkspace();
    return null;
  },

  signDocument: async (docId) => {
    const res = await get().apiRequest(`/api/v3/documents/${docId}/esign`, {
      method: 'POST',
      body: JSON.stringify({ actorId: get().authUser?.id }),
    });
    if (!res.ok) {
      get().pushToast('error', res.error || 'E-sign failed');
      return res.error || 'Failed';
    }
    get().pushToast('success', `E-signature verified for ${res.data.fileName}`);
    await get().hydrateWorkspace();
    return null;
  },

  completeChecklistItem: async (itemId) => {
    const res = await get().apiRequest(`/api/v3/checklists/${itemId}/complete`, { method: 'POST', body: '{}' });
    if (!res.ok) {
      get().pushToast('error', res.error || 'Checklist update failed');
      return res.error || 'Failed';
    }
    get().pushToast('success', `Checklist item "${res.data.itemName}" verified`);
    await get().hydrateWorkspace();
    return null;
  },

  reviewTransactionCompliance: async (txId, decision, comments) => {
    const res = await get().apiRequest('/api/v3/reviews', {
      method: 'POST',
      body: JSON.stringify({
        transactionId: txId,
        reviewerId: get().authUser?.id,
        reviewStatus: decision,
        comments: comments || `Reviewed by ${get().authUser?.roleName}`,
      }),
    });
    if (!res.ok) {
      get().pushToast('error', res.error || 'Compliance review blocked');
      return { ok: false, error: res.error };
    }
    get().pushToast('success', `Compliance packet marked ${decision}`);
    await get().hydrateWorkspace();
    return { ok: true };
  },

  assignPartner: async (txId, providerType, providerName) => {
    const res = await get().apiRequest('/api/v3/tasks', {
      method: 'POST',
      body: JSON.stringify({ transactionId: txId, providerType, providerName }),
    });
    if (!res.ok) {
      get().pushToast('error', res.error || 'Partner assignment failed');
      return res.error || 'Failed';
    }
    get().pushToast('success', `Assigned ${providerType}: ${providerName}`);
    await get().hydrateWorkspace();
    return null;
  },

  completePartnerTask: async (taskId) => {
    const res = await get().apiRequest(`/api/v3/tasks/${taskId}/callback`, {
      method: 'POST',
      headers: { 'Idempotency-Key': `cb-${taskId}` },
      body: JSON.stringify({ status: 'COMPLETED', comments: 'Verified via partner callback' }),
    });
    if (!res.ok) {
      get().pushToast('error', res.error || 'Callback failed');
      return { ok: false, error: res.error };
    }
    get().pushToast('success', res.data?.idempotentReplay ? 'Idempotent replay returned cached completion' : 'Partner task completed via callback');
    await get().hydrateWorkspace();
    return { ok: true };
  },

  calculateAndQueuePayout: async (txId, planId, grossCommission, capRemaining, deductions, recipientName) => {
    const calcRes = await get().apiRequest<any>('/api/v3/calculations', {
      method: 'POST',
      body: JSON.stringify({ transactionId: txId, planId, grossCommission, capRemaining, deductions }),
    });
    if (!calcRes.ok || !calcRes.data?.id) {
      get().pushToast('error', calcRes.error || 'Calculation failed');
      return calcRes.error || 'Failed';
    }

    const payRes = await get().apiRequest('/api/v3/payouts', {
      method: 'POST',
      body: JSON.stringify({
        calculationId: calcRes.data.id,
        recipientId: '55555555-5555-5555-5555-555555555501',
        recipientName: recipientName || 'Sophia Alvarez',
        requestedBy: get().authUser?.id,
      }),
    });
    if (!payRes.ok) {
      get().pushToast('error', payRes.error || 'Payout creation failed');
      return payRes.error || 'Failed';
    }
    get().pushToast('success', `Queued payout ${payRes.data.payoutReference} ($${Number(payRes.data.amount).toLocaleString()})`);
    await get().hydrateWorkspace();
    return null;
  },

  approvePayout: async (payoutId) => {
    const res = await get().apiRequest(`/api/v3/payouts/${payoutId}/approve`, {
      method: 'POST',
      body: JSON.stringify({ approverId: get().authUser?.id }),
    });
    if (!res.ok) {
      get().pushToast('error', res.error || 'Payout approval blocked');
      return { ok: false, error: res.error };
    }
    get().pushToast('success', `Approved payout ${res.data.payoutReference}`);
    await get().hydrateWorkspace();
    return { ok: true };
  },

  onboardAgent: async (firstName, lastName, email, licenseNumber, stateCode, officeId) => {
    const res = await get().apiRequest('/api/v3/agents', {
      method: 'POST',
      body: JSON.stringify({
        officeId: officeId || '33333333-3333-3333-3333-333333333301',
        firstName,
        lastName,
        email,
        licenseNumber,
        stateCode,
      }),
    });
    if (!res.ok) {
      get().pushToast('error', res.error || 'Agent onboarding failed');
      return res.error || 'Failed';
    }
    get().pushToast('success', `Onboarded ${firstName} ${lastName}`);
    await get().hydrateWorkspace();
    return null;
  },

  registerLicense: async (agentId, licenseNumber, stateCode, expirationDate) => {
    const res = await get().apiRequest('/api/v3/licenses', {
      method: 'POST',
      body: JSON.stringify({
        agentId,
        licenseNumber,
        stateCode,
        issueDate: new Date().toISOString().slice(0, 10),
        expirationDate,
      }),
    });
    if (!res.ok) {
      get().pushToast('error', res.error || 'License registration failed');
      return res.error || 'Failed';
    }
    get().pushToast('success', `Registered license ${licenseNumber} (${stateCode})`);
    await get().hydrateWorkspace();
    return null;
  },
}));
