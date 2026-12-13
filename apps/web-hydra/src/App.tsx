import React, { useEffect, useMemo, useState } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import {
  Building2, CheckCircle2, ClipboardCheck, DollarSign, FileText,
  Home, Layers, LogOut, ShieldCheck, Users, AlertTriangle, Download,
  Server, PanelLeftClose, PanelLeftOpen, RefreshCw, Activity, Menu, X, ExternalLink, Upload
} from 'lucide-react';
import {
  useBrokerFlowStore, PropertyItem, TransactionItem, PayoutItem, AgentItem, AuthUser
} from './store/useBrokerFlowStore';
import { AuthPage } from './components/AuthPage';
import { RoleDashboard } from './components/RoleDashboard';
import { DataTable } from './components/DataTable';
import { TransactionDrawer } from './components/TransactionDrawer';
import { ROLE_WORKSPACES, TabId } from './config/roleWorkspaces';
import { calculateGrossToNet } from './utils/commission';

const TAB_META: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Role Dashboard', icon: Layers },
  { id: 'properties', label: 'Properties & Offers', icon: Home },
  { id: 'transactions', label: 'Transactions & Milestones', icon: ClipboardCheck },
  { id: 'compliance', label: 'Compliance & E-Sign', icon: ShieldCheck },
  { id: 'partners', label: 'Partners & Chaos Mock', icon: Building2 },
  { id: 'commissions', label: 'Commissions & Payouts', icon: DollarSign },
  { id: 'backoffice', label: 'Back Office & Licenses', icon: Users },
  { id: 'admin', label: 'RBAC, Health & API Log', icon: Server },
];

async function computeFileSha256(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function App() {
  const store = useBrokerFlowStore();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showApiFeed, setShowApiFeed] = useState(false);

  // Forms
  const [txAddress, setTxAddress] = useState('');
  const [txOffer, setTxOffer] = useState('1950000');
  const [txCloseDate, setTxCloseDate] = useState('2027-02-15');
  const [docType, setDocType] = useState('Seller Property Disclosures');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [selectedTxForDoc, setSelectedTxForDoc] = useState('');

  // Commission live calculator
  const [grossComm, setGrossComm] = useState('60625');
  const [capRemaining, setCapRemaining] = useState('25000');
  const [deductions, setDeductions] = useState('250');
  const [planId, setPlanId] = useState('bbbbbbb1-bbbb-bbbb-bbbb-bbbbbbbbbbb1');

  // Back Office forms
  const [agentFirst, setAgentFirst] = useState('');
  const [agentLast, setAgentLast] = useState('');
  const [agentEmail, setAgentEmail] = useState('');
  const [agentLicense, setAgentLicense] = useState('');
  const [agentState, setAgentState] = useState('CA');
  const [licAgentId, setLicAgentId] = useState('');
  const [licNum, setLicNum] = useState('');
  const [licExp, setLicExp] = useState('2028-12-31');

  // Property form
  const [propStreet, setPropStreet] = useState('');
  const [propCity, setPropCity] = useState('');
  const [propState, setPropState] = useState('CA');
  const [propBeds, setPropBeds] = useState('4');
  const [propBaths, setPropBaths] = useState('3');
  const [propSqft, setPropSqft] = useState('2400');
  const [propPrice, setPropPrice] = useState('1750000');

  useEffect(() => {
    if (store.accessToken && store.authUser) {
      void store.hydrateWorkspace();
    }
  }, [store.accessToken]);

  const activePlan = store.plans.find((p) => p.id === planId) || {
    id: planId,
    planName: 'Standard 80/20 Split',
    brokerageSplit: 20,
    agentSplit: 80,
    teamSplit: 0,
    capAmount: 25000,
  };

  const livePreview = useMemo(
    () =>
      calculateGrossToNet({
        grossCommission: Math.max(0, Number(grossComm) || 0),
        brokerageSplit: activePlan.brokerageSplit,
        agentSplit: activePlan.agentSplit,
        teamSplit: activePlan.teamSplit,
        capRemaining: Math.max(0, Number(capRemaining) || 0),
        deductions: Math.max(0, Number(deductions) || 0),
      }),
    [grossComm, capRemaining, deductions, activePlan]
  );

  const txColumns = useMemo<ColumnDef<TransactionItem, any>[]>(
    () => [
      { accessorKey: 'transactionNumber', header: 'Deal #' },
      { accessorKey: 'propertyAddress', header: 'Property Address', cell: ({ row }) => row.original.propertyAddress || 'Brokerage Transaction' },
      { accessorKey: 'acceptedOfferAmount', header: 'Offer Price', cell: ({ row }) => `$${Number(row.original.acceptedOfferAmount).toLocaleString()}` },
      { accessorKey: 'targetCloseDate', header: 'Target Close' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 font-semibold">{row.original.status}</span> },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <button
            onClick={(e) => {
              e.stopPropagation();
              store.setSelectedTxId(row.original.id);
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
          >
            Open Dossier <ExternalLink className="w-3 h-3" />
          </button>
        ),
      },
    ],
    []
  );

  const propertyColumns = useMemo<ColumnDef<PropertyItem, any>[]>(
    () => [
      { accessorKey: 'mlsNumber', header: 'MLS #' },
      { accessorKey: 'streetAddress', header: 'Address', cell: ({ row }) => `${row.original.streetAddress}, ${row.original.city}, ${row.original.state}` },
      { id: 'specs', header: 'Specs', cell: ({ row }) => `${row.original.bedrooms ?? 3} bd • ${row.original.bathrooms ?? 2} ba • ${(row.original.squareFeet ?? 2000).toLocaleString()} sqft` },
      { accessorKey: 'listingPrice', header: 'List Price', cell: ({ row }) => `$${Number(row.original.listingPrice).toLocaleString()}` },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 font-medium">{row.original.status}</span> },
      {
        id: 'offer',
        header: 'Action',
        cell: ({ row }) =>
          row.original.status === 'ACTIVE' ? (
            <button
              onClick={() => void store.submitOffer(row.original.id, 'Qualified Buyer LLC', row.original.listingPrice - 15000)}
              className="text-xs bg-slate-900 text-white px-3 py-1 rounded-md"
            >
              Submit Offer
            </button>
          ) : (
            <span className="text-xs text-slate-400">Under Contract</span>
          ),
      },
    ],
    []
  );

  const payoutColumns = useMemo<ColumnDef<PayoutItem, any>[]>(
    () => [
      { accessorKey: 'payoutReference', header: 'Payout Ref' },
      { accessorKey: 'recipientName', header: 'Recipient', cell: ({ row }) => row.original.recipientName || 'Agent' },
      { accessorKey: 'planName', header: 'Plan', cell: ({ row }) => row.original.planName || 'Split Plan' },
      { accessorKey: 'amount', header: 'Net Payout', cell: ({ row }) => <span className="font-semibold">${Number(row.original.amount).toLocaleString()}</span> },
      {
        accessorKey: 'approvalStatus',
        header: 'Status',
        cell: ({ row }) => (
          <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${row.original.approvalStatus === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
            {row.original.approvalStatus}
          </span>
        ),
      },
      {
        id: 'approve',
        header: 'Approval',
        cell: ({ row }) =>
          row.original.approvalStatus !== 'APPROVED' ? (
            <button
              onClick={() => void store.approvePayout(row.original.id)}
              className="text-xs bg-slate-900 text-white px-3 py-1 rounded-md inline-flex items-center gap-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
            </button>
          ) : (
            <span className="text-xs text-emerald-700 font-semibold">Approved</span>
          ),
      },
    ],
    []
  );

  const agentColumns = useMemo<ColumnDef<AgentItem, any>[]>(
    () => [
      { id: 'name', header: 'Agent', cell: ({ row }) => `${row.original.firstName} ${row.original.lastName}` },
      { accessorKey: 'email', header: 'Email' },
      { accessorKey: 'officeName', header: 'Office', cell: ({ row }) => row.original.officeName || 'San Francisco Flagship' },
      {
        id: 'license',
        header: 'License',
        cell: ({ row }) => {
          const lic = store.licenses.find((l) => l.agentId === row.original.id);
          return lic ? `${lic.stateCode} ${lic.licenseNumber} (Exp ${lic.expirationDate})` : 'Pending';
        },
      },
      {
        id: 'licStatus',
        header: 'Compliance',
        cell: ({ row }) => {
          const lic = store.licenses.find((l) => l.agentId === row.original.id);
          const status = lic?.status || row.original.status;
          return (
            <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${status === 'EXPIRING_SOON' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
              {status}
            </span>
          );
        },
      },
    ],
    [store.licenses]
  );

  const userColumns = useMemo<ColumnDef<AuthUser, any>[]>(
    () => [
      { id: 'name', header: 'Name', cell: ({ row }) => `${row.original.firstName} ${row.original.lastName}` },
      { accessorKey: 'username', header: 'Username' },
      { accessorKey: 'email', header: 'Email' },
      { accessorKey: 'roleName', header: 'Role', cell: ({ row }) => <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 font-medium">{row.original.roleName}</span> },
    ],
    []
  );

  if (!store.accessToken || !store.authUser) {
    return <AuthPage />;
  }

  const isAdmin = store.authUser.roleName === 'Administrator';
  const workspace = ROLE_WORKSPACES[store.authUser.roleName] || ROLE_WORKSPACES.Agent;
  const visibleTabs = TAB_META.filter((t) => workspace.allowedTabs.includes(t.id));
  const currentTab = workspace.allowedTabs.includes(store.activeTab as TabId) ? store.activeTab : 'dashboard';

  const exportCsv = () => {
    const header = 'TransactionNumber,PropertyAddress,OfferAmount,TargetCloseDate,Status\n';
    const rows = store.transactions
      .map((t) => `"${t.transactionNumber}","${t.propertyAddress || ''}",${t.acceptedOfferAmount},${t.targetCloseDate},${t.status}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'brokerflow-transactions.csv';
    a.click();
    URL.revokeObjectURL(url);
    store.pushToast('info', 'Exported brokerflow-transactions.csv');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100 select-none">
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
        {!store.sidebarCollapsed && (
          <div className="flex items-center gap-2 overflow-hidden">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-400 shrink-0" />
            <span className="font-bold tracking-tight text-white truncate">BrokerFlow Nexus</span>
          </div>
        )}
        <button
          data-testid="sidebar-toggle"
          onClick={() => store.toggleSidebar()}
          title={store.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 hidden lg:inline-flex"
        >
          {store.sidebarCollapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
        </button>
        <button onClick={() => setMobileNavOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-white lg:hidden">
          <X className="w-5 h-5" />
        </button>
      </div>

      {!store.sidebarCollapsed && (
        <div className="px-4 py-3 border-b border-slate-800/80">
          <span className={`inline-block text-[11px] px-2.5 py-0.5 rounded-full border font-medium ${workspace.badgeColor}`}>
            {store.authUser.roleName}
          </span>
        </div>
      )}

      <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto">
        {visibleTabs.map((t) => {
          const Icon = t.icon;
          const active = currentTab === t.id;
          return (
            <button
              key={t.id}
              data-testid={`tab-${t.id}`}
              title={store.sidebarCollapsed ? t.label : undefined}
              onClick={() => {
                store.setTab(t.id);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                active
                  ? 'bg-teal-600/20 text-teal-300 border border-teal-500/30'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white border border-transparent'
              } ${store.sidebarCollapsed ? 'justify-center' : ''}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {!store.sidebarCollapsed && <span className="truncate">{t.label}</span>}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800 space-y-2">
        {!store.sidebarCollapsed && (
          <div className="px-2 py-1">
            <p className="text-xs font-semibold text-white truncate">{store.authUser.firstName} {store.authUser.lastName}</p>
            <p className="text-[11px] text-slate-400 truncate">{store.authUser.email}</p>
          </div>
        )}
        <button
          data-testid="logout-button"
          title="Sign Out"
          onClick={() => store.logout()}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition ${
            store.sidebarCollapsed ? 'justify-center' : ''
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!store.sidebarCollapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside data-testid="left-sidebar" className={`hidden lg:block shrink-0 transition-all duration-200 ${store.sidebarCollapsed ? 'w-16' : 'w-64'}`}>
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full shadow-xl">{sidebarContent}</div>
          <div className="flex-1 bg-slate-950/60" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setMobileNavOpen(true)} className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden">
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base font-bold text-slate-900 truncate">{workspace.title}</h1>
              <p className="text-xs text-slate-500 truncate hidden sm:block">{workspace.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => void store.hydrateWorkspace()}
              className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${store.hydrating ? 'animate-spin' : ''}`} />
              Sync
            </button>
            {isAdmin && (
              <button
                data-testid="toggle-api-feed"
                onClick={() => setShowApiFeed((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800"
              >
                <Activity className="w-3.5 h-3.5 text-teal-400" />
                API Log ({store.apiLogs.length})
              </button>
            )}
          </div>
        </header>

        {isAdmin && showApiFeed && (
          <div data-testid="admin-api-log-drawer" className="bg-slate-950 text-slate-200 px-6 py-3 border-b border-slate-800 text-xs font-mono max-h-48 overflow-y-auto">
            <div className="flex justify-between items-center mb-1.5 text-teal-300 font-semibold">
              <span>Administrator APIv3 Gateway Telemetry Log</span>
              <button onClick={() => setShowApiFeed(false)} className="text-slate-400 hover:text-white">Hide</button>
            </div>
            {store.apiLogs.map((l) => (
              <div key={l.id} className="flex items-center justify-between py-0.5 border-b border-slate-900">
                <span><span className="text-teal-400">{l.method}</span> {l.path}</span>
                <span className={l.status < 400 ? 'text-emerald-400' : 'text-rose-400'}>{l.status} ({l.durationMs}ms)</span>
              </div>
            ))}
          </div>
        )}

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6">
          {currentTab === 'dashboard' && <RoleDashboard role={store.authUser.roleName} />}

          {currentTab === 'properties' && (
            <div className="space-y-6">
              {workspace.canManageProperties && (
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                  <h2 className="font-semibold text-slate-900">Register Property & Publish Listing</h2>
                  <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                    <input placeholder="Street address" value={propStreet} onChange={(e) => setPropStreet(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm md:col-span-2" />
                    <input placeholder="City" value={propCity} onChange={(e) => setPropCity(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                    <input placeholder="State" value={propState} onChange={(e) => setPropState(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                    <input type="number" placeholder="Price ($)" value={propPrice} onChange={(e) => setPropPrice(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                    <button
                      onClick={async () => {
                        if (!propStreet.trim()) return;
                        await store.registerProperty({
                          streetAddress: propStreet,
                          city: propCity || 'San Francisco',
                          state: propState || 'CA',
                          propertyType: 'Single Family',
                          bedrooms: Number(propBeds),
                          bathrooms: Number(propBaths),
                          squareFeet: Number(propSqft),
                          listingPrice: Number(propPrice),
                        });
                        setPropStreet('');
                      }}
                      className="bg-teal-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-teal-800"
                    >
                      Publish
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-3 max-w-md text-xs text-slate-600">
                    <label>Beds <input type="number" value={propBeds} onChange={(e) => setPropBeds(e.target.value)} className="mt-1 w-full border border-slate-300 rounded px-2 py-1" /></label>
                    <label>Baths <input type="number" value={propBaths} onChange={(e) => setPropBaths(e.target.value)} className="mt-1 w-full border border-slate-300 rounded px-2 py-1" /></label>
                    <label>SqFt <input type="number" value={propSqft} onChange={(e) => setPropSqft(e.target.value)} className="mt-1 w-full border border-slate-300 rounded px-2 py-1" /></label>
                  </div>
                </div>
              )}

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <h2 className="font-semibold text-slate-900">Property & Listing Portfolio</h2>
                <DataTable data={store.properties} columns={propertyColumns} searchPlaceholder="Search MLS #, address, city..." />
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <h2 className="font-semibold text-slate-900">Buyer Offers Queue</h2>
                {store.offers.map((o) => (
                  <div key={o.id} className="p-3 rounded-lg border border-slate-200 flex justify-between items-center text-sm">
                    <div>
                      <p className="font-semibold text-slate-900">{o.streetAddress}</p>
                      <p className="text-xs text-slate-500">Buyer: {o.buyerName} • Offer: ${Number(o.offerAmount).toLocaleString()}</p>
                    </div>
                    {o.status !== 'ACCEPTED' ? (
                      <button onClick={() => void store.acceptOffer(o.id)} className="text-xs bg-teal-700 text-white px-3 py-1.5 rounded-md font-semibold">
                        Accept Offer & Open Deal
                      </button>
                    ) : (
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-medium">ACCEPTED</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {currentTab === 'transactions' && (
            <div className="space-y-6">
              {workspace.canCreateTransaction && (
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                  <div className="flex justify-between items-center">
                    <h2 className="font-semibold text-slate-900">Create Transaction from Accepted Offer</h2>
                    <button onClick={exportCsv} className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50">
                      <Download className="w-3.5 h-3.5" /> Export CSV
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                    <input placeholder="Property street address" value={txAddress} onChange={(e) => setTxAddress(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm md:col-span-2" />
                    <input type="number" placeholder="Offer amount" value={txOffer} onChange={(e) => setTxOffer(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                    <input type="date" value={txCloseDate} onChange={(e) => setTxCloseDate(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                    <button
                      onClick={async () => {
                        if (!txAddress.trim()) return;
                        await store.createTransaction(txAddress, Number(txOffer), txCloseDate);
                        setTxAddress('');
                      }}
                      className="bg-teal-700 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-teal-800"
                    >
                      Open Deal
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <div className="flex justify-between items-center">
                  <h2 className="font-semibold text-slate-900">Transactions Ledger (Click any deal to manage milestones, docs & close)</h2>
                  {!workspace.canCreateTransaction && (
                    <button onClick={exportCsv} className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50">
                      <Download className="w-3.5 h-3.5" /> Export CSV
                    </button>
                  )}
                </div>
                <DataTable
                  data={store.transactions}
                  columns={txColumns}
                  searchPlaceholder="Search transactions..."
                  onRowClick={(tx) => store.setSelectedTxId(tx.id)}
                />
              </div>
            </div>
          )}

          {currentTab === 'compliance' && (
            <div className="space-y-6">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-teal-700" /> Upload Versioned Document (Real SHA-256) & E-Signature
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
                  <select
                    value={selectedTxForDoc || store.transactions[0]?.id || ''}
                    onChange={(e) => setSelectedTxForDoc(e.target.value)}
                    className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    {store.transactions.map((t) => (
                      <option key={t.id} value={t.id}>{t.transactionNumber}</option>
                    ))}
                  </select>
                  <input value={docType} onChange={(e) => setDocType(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm" placeholder="Document Type" />
                  <input type="file" onChange={(e) => setDocFile(e.target.files?.[0] || null)} className="text-xs file:mr-2 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-900 file:text-white" />
                  <button
                    onClick={async () => {
                      const txId = selectedTxForDoc || store.transactions[0]?.id || '99999999-9999-9999-9999-999999999901';
                      const name = docFile ? docFile.name : `${docType.toLowerCase().replace(/\s+/g, '-')}.pdf`;
                      const hash = docFile ? await computeFileSha256(docFile) : undefined;
                      await store.uploadDocument(txId, docType, name, hash);
                      setDocFile(null);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 bg-teal-700 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-teal-800"
                  >
                    <Upload className="w-4 h-4" /> Upload
                  </button>
                </div>

                <div className="divide-y divide-slate-200">
                  {store.documents.map((d) => (
                    <div key={d.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <div>
                        <p className="font-medium text-slate-900">{d.documentType} — {d.fileName} (v{d.version})</p>
                        <p className="text-xs text-slate-500 font-mono">SHA-256: {d.checksum}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${d.esignStatus === 'SIGNED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                          {d.esignStatus}
                        </span>
                        {d.esignStatus !== 'SIGNED' && (
                          <button onClick={() => void store.signDocument(d.id)} className="text-xs bg-slate-900 text-white px-3 py-1.5 rounded-md">
                            Simulate E-Sign
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <h3 className="font-semibold text-slate-900">Required Compliance Checklist</h3>
                {store.checklists.map((c) => (
                  <div key={c.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center text-sm">
                    <span>{c.itemName}</span>
                    {c.completed ? (
                      <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-medium">Completed</span>
                    ) : (
                      <button onClick={() => void store.completeChecklistItem(c.id)} className="text-xs bg-teal-700 text-white px-3 py-1.5 rounded-md">
                        Verify Item
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {currentTab === 'partners' && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-3">
                <h2 className="font-semibold text-slate-900">Partner Tasks & Chaos Simulator (Python FastAPI)</h2>
                <div className="flex items-center gap-2 text-xs bg-slate-100 px-3 py-1.5 rounded-lg">
                  <span>Chaos Failure Rate: <strong>{Math.round(store.chaosFailureRate * 100)}%</strong></span>
                  <input type="range" min={0} max={1} step={0.25} value={store.chaosFailureRate} onChange={(e) => void store.setChaosFailureRate(Number(e.target.value))} />
                </div>
              </div>
              <div className="divide-y divide-slate-200">
                {store.partnerTasks.map((pt) => (
                  <div key={pt.id} className="py-3 flex justify-between items-center text-sm">
                    <div>
                      <p className="font-medium text-slate-900">{pt.providerType}: {pt.providerName}</p>
                      <p className="text-xs text-slate-500">Status: {pt.status}</p>
                    </div>
                    {workspace.canManagePartners && pt.status !== 'COMPLETED' && (
                      <button onClick={() => void store.completePartnerTask(pt.id)} className="text-xs bg-teal-700 text-white px-3 py-1.5 rounded-md">
                        Trigger Idempotent Callback
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {currentTab === 'commissions' && (
            <div className="space-y-6">
              {workspace.canCalculateCommission && (
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                  <h2 className="font-semibold text-slate-900">Live Gross-to-Net Commission Calculator (Integer Cents)</h2>
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                    <label className="text-xs font-medium text-slate-600">
                      Gross Commission ($)
                      <input type="number" value={grossComm} onChange={(e) => setGrossComm(e.target.value)} className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900" />
                    </label>
                    <label className="text-xs font-medium text-slate-600">
                      Commission Plan
                      <select value={planId} onChange={(e) => setPlanId(e.target.value)} className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 bg-white">
                        {store.plans.map((p) => (
                          <option key={p.id} value={p.id}>{p.planName}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs font-medium text-slate-600">
                      Cap Remaining ($)
                      <input type="number" value={capRemaining} onChange={(e) => setCapRemaining(e.target.value)} className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900" />
                    </label>
                    <label className="text-xs font-medium text-slate-600">
                      Brokerage Fees ($)
                      <input type="number" value={deductions} onChange={(e) => setDeductions(e.target.value)} className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900" />
                    </label>
                    <div className="flex items-end">
                      <button
                        onClick={async () => {
                          const txId = store.transactions[0]?.id || '99999999-9999-9999-9999-999999999901';
                          await store.calculateAndQueuePayout(txId, planId, Number(grossComm), Number(capRemaining), Number(deductions), 'Sophia Alvarez');
                        }}
                        className="w-full bg-teal-700 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-teal-800"
                      >
                        Queue Payout
                      </button>
                    </div>
                  </div>

                  {/* Live Split Preview Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-xs">
                    <div className="p-3 rounded-lg bg-slate-50">
                      <span className="text-slate-500 block">Gross Commission</span>
                      <span className="text-base font-bold text-slate-900">${livePreview.grossCommission.toLocaleString()}</span>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50">
                      <span className="text-slate-500 block">Brokerage Split</span>
                      <span className="text-base font-bold text-slate-900">${livePreview.brokerageAmount.toLocaleString()}</span>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50">
                      <span className="text-slate-500 block">Team / Deductions</span>
                      <span className="text-base font-bold text-slate-900">${(livePreview.teamAmount + livePreview.deductionAmount).toLocaleString()}</span>
                    </div>
                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                      <span className="text-emerald-700 block font-medium">Net Agent Payout</span>
                      <span className="text-base font-bold text-emerald-900">${livePreview.agentAmount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <h2 className="font-semibold text-slate-900">Maker-Checker Payout Ledger</h2>
                <DataTable data={store.payouts} columns={payoutColumns} searchPlaceholder="Search payouts..." />
              </div>
            </div>
          )}

          {currentTab === 'backoffice' && (
            <div className="space-y-6">
              {workspace.canManageAgents && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                    <h2 className="font-semibold text-slate-900">Onboard New Agent</h2>
                    <div className="grid grid-cols-2 gap-2">
                      <input placeholder="First name" value={agentFirst} onChange={(e) => setAgentFirst(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                      <input placeholder="Last name" value={agentLast} onChange={(e) => setAgentLast(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                      <input placeholder="Email" value={agentEmail} onChange={(e) => setAgentEmail(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm col-span-2" />
                      <input placeholder="License #" value={agentLicense} onChange={(e) => setAgentLicense(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                      <input placeholder="State (e.g. CA)" value={agentState} onChange={(e) => setAgentState(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                    </div>
                    <button
                      onClick={async () => {
                        if (!agentFirst || !agentEmail) return;
                        await store.onboardAgent(agentFirst, agentLast || 'Agent', agentEmail, agentLicense || 'DRE-NEW', agentState || 'CA');
                        setAgentFirst(''); setAgentLast(''); setAgentEmail(''); setAgentLicense('');
                      }}
                      className="bg-teal-700 text-white rounded-lg px-4 py-2 text-sm font-medium"
                    >
                      Onboard Agent
                    </button>
                  </div>

                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                    <h2 className="font-semibold text-slate-900">Register / Renew Agent License</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select value={licAgentId || store.agents[0]?.id || ''} onChange={(e) => setLicAgentId(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white sm:col-span-3">
                        {store.agents.map((a) => (
                          <option key={a.id} value={a.id}>{a.firstName} {a.lastName}</option>
                        ))}
                      </select>
                      <input placeholder="License #" value={licNum} onChange={(e) => setLicNum(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm sm:col-span-2" />
                      <input type="date" value={licExp} onChange={(e) => setLicExp(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                    </div>
                    <button
                      onClick={async () => {
                        const targetId = licAgentId || store.agents[0]?.id;
                        if (!targetId || !licNum.trim()) return;
                        await store.registerLicense(targetId, licNum, 'CA', licExp);
                        setLicNum('');
                      }}
                      className="bg-slate-900 text-white rounded-lg px-4 py-2 text-sm font-medium"
                    >
                      Register License
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <h2 className="font-semibold text-slate-900">Agent & License Directory</h2>
                <DataTable data={store.agents} columns={agentColumns} searchPlaceholder="Search agents by name, email, office..." />
              </div>
            </div>
          )}

          {currentTab === 'admin' && isAdmin && (
            <div className="space-y-6">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <h2 className="font-semibold text-slate-900">Live Microservice Health (7 Bounded Services)</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {store.serviceHealth.map((s) => (
                    <div key={s.service} className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex justify-between items-center text-xs">
                      <span className="font-semibold capitalize text-slate-800">{s.service}</span>
                      <span className={`px-2 py-0.5 rounded-full font-medium ${s.status === 'HEALTHY' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                        {s.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <h2 className="font-semibold text-slate-900">Registered Platform Users</h2>
                <DataTable data={store.users} columns={userColumns} searchPlaceholder="Search users..." />
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <h2 className="font-semibold text-slate-900">Administrator Live APIv3 Gateway Log</h2>
                <div className="bg-slate-950 text-slate-200 rounded-lg p-3 font-mono text-xs max-h-60 overflow-y-auto space-y-1">
                  {store.apiLogs.map((l) => (
                    <div key={l.id} className="flex justify-between border-b border-slate-900 py-1">
                      <span><span className="text-teal-400">{l.method}</span> {l.path} <span className="text-slate-500">({l.correlationId.slice(0, 8)})</span></span>
                      <span className={l.status < 400 ? 'text-emerald-400' : 'text-rose-400'}>{l.status} • {l.durationMs}ms</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Transaction Dossier Drawer */}
      <TransactionDrawer />

      {/* Toast Stack */}
      <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm w-full pointer-events-none">
        {store.toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto px-4 py-3 rounded-xl shadow-lg border text-xs font-medium flex items-center justify-between gap-3 ${
              t.type === 'error'
                ? 'bg-rose-950 text-rose-100 border-rose-800'
                : t.type === 'success'
                ? 'bg-emerald-950 text-emerald-100 border-emerald-800'
                : 'bg-slate-900 text-slate-100 border-slate-700'
            }`}
          >
            <span className="flex items-center gap-2">
              {t.type === 'error' ? <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
              {t.message}
            </span>
            <button onClick={() => store.dismissToast(t.id)} className="opacity-70 hover:opacity-100">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
