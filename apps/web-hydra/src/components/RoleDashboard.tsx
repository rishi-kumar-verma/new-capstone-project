import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { ColumnDef } from '@tanstack/react-table';
import {
  CheckCircle2, Clock, FileWarning, ShieldAlert, Building2, DollarSign, Users, Activity, Server, ExternalLink
} from 'lucide-react';
import {
  useBrokerFlowStore, UserRole, TransactionItem, PayoutItem, AuditItem
} from '../store/useBrokerFlowStore';
import { DataTable } from './DataTable';

interface Props {
  role: UserRole;
}

const COLORS = ['#0f766e', '#0284c7', '#f59e0b'];

export function RoleDashboard({ role }: Props) {
  const store = useBrokerFlowStore();
  const totalVolume = store.transactions.reduce((acc, t) => acc + Number(t.acceptedOfferAmount || 0), 0);
  const openMilestones = store.milestones.filter((m) => m.status !== 'COMPLETED' && m.status !== 'WAIVED');
  const unsignedDocs = store.documents.filter((d) => d.esignStatus !== 'SIGNED');
  const pendingPayouts = store.payouts.filter((p) => p.approvalStatus === 'PENDING_APPROVAL');
  const approvedTotal = store.payouts
    .filter((p) => p.approvalStatus === 'APPROVED')
    .reduce((acc, p) => acc + Number(p.amount || 0), 0);

  const txColumns = useMemo<ColumnDef<TransactionItem, any>[]>(
    () => [
      { accessorKey: 'transactionNumber', header: 'Deal #' },
      {
        accessorKey: 'propertyAddress',
        header: 'Property',
        cell: ({ row }) => row.original.propertyAddress || 'Brokerage Transaction',
      },
      {
        accessorKey: 'acceptedOfferAmount',
        header: 'Offer Value',
        cell: ({ row }) => `$${Number(row.original.acceptedOfferAmount).toLocaleString()}`,
      },
      { accessorKey: 'targetCloseDate', header: 'Target Close' },
      {
        accessorKey: 'status',
        header: 'Stage',
        cell: ({ row }) => (
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 font-semibold">{row.original.status}</span>
        ),
      },
      {
        id: 'inspect',
        header: 'Dossier',
        cell: ({ row }) => (
          <button
            onClick={(e) => {
              e.stopPropagation();
              store.setSelectedTxId(row.original.id);
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
          >
            Inspect <ExternalLink className="w-3 h-3" />
          </button>
        ),
      },
    ],
    []
  );

  const auditColumns = useMemo<ColumnDef<AuditItem, any>[]>(
    () => [
      { accessorKey: 'eventType', header: 'Event' },
      {
        accessorKey: 'details',
        header: 'Summary',
        cell: ({ row }) => {
          const d = row.original.details || {};
          return Object.entries(d)
            .map(([k, v]) => `${k}: ${String(v)}`)
            .join(' • ') || 'Recorded';
        },
      },
      {
        accessorKey: 'createdAt',
        header: 'Timestamp',
        cell: ({ row }) => row.original.createdAt?.slice(0, 19).replace('T', ' '),
      },
    ],
    []
  );

  if (role === 'Transaction Coordinator') {
    return (
      <div className="space-y-6" data-testid="dashboard-tc">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Active Transactions" value={String(store.transactions.length)} icon={Clock} />
          <StatCard label="Open Milestones" value={String(openMilestones.length)} icon={CheckCircle2} accent="text-amber-700" />
          <StatCard label="Active Partner Tasks" value={String(store.partnerTasks.filter((p) => p.status !== 'COMPLETED').length)} icon={Building2} />
          <StatCard label="Pending E-Sign Docs" value={String(unsignedDocs.length)} icon={FileWarning} />
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="font-semibold text-slate-900">Active Deal Pipeline (Click row to open Dossier)</h3>
            <button onClick={() => store.setTab('transactions')} className="text-xs text-teal-700 font-semibold hover:underline">
              + New Transaction →
            </button>
          </div>
          <DataTable
            data={store.transactions}
            columns={txColumns}
            searchPlaceholder="Search deals by number, address, status..."
            onRowClick={(tx) => store.setSelectedTxId(tx.id)}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="font-semibold text-slate-900">Upcoming Milestone Deadlines</h3>
            {openMilestones.slice(0, 5).map((m) => (
              <div key={m.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center text-sm">
                <div>
                  <p className="font-medium text-slate-900">{m.milestoneType}</p>
                  <p className="text-xs text-slate-500">Due {m.dueDate} • {m.status}</p>
                </div>
                <button
                  onClick={() => void store.updateMilestone(m.id, 'COMPLETED')}
                  className="text-xs bg-teal-700 text-white px-3 py-1.5 rounded-md hover:bg-teal-800"
                >
                  Mark Complete
                </button>
              </div>
            ))}
            {openMilestones.length === 0 && <p className="text-sm text-slate-500">All milestones completed.</p>}
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="font-semibold text-slate-900">Partner Coordination SLA</h3>
            {store.partnerTasks.map((pt) => (
              <div key={pt.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center text-sm">
                <div>
                  <p className="font-medium text-slate-900">{pt.providerType} — {pt.providerName}</p>
                  <p className="text-xs text-slate-500">Status: {pt.status}</p>
                </div>
                {pt.status !== 'COMPLETED' ? (
                  <button
                    onClick={() => void store.completePartnerTask(pt.id)}
                    className="text-xs bg-slate-900 text-white px-3 py-1.5 rounded-md"
                  >
                    Trigger Callback
                  </button>
                ) : (
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-medium">COMPLETED</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (role === 'Compliance Broker') {
    const incompleteChecklist = store.checklists.filter((c) => c.required && !c.completed);
    return (
      <div className="space-y-6" data-testid="dashboard-compliance">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Checklist Items Open" value={String(incompleteChecklist.length)} icon={ShieldAlert} accent="text-amber-700" />
          <StatCard label="Unsigned Documents" value={String(unsignedDocs.length)} icon={FileWarning} accent="text-rose-700" />
          <StatCard label="Broker Reviews" value={String(store.reviews.length)} icon={CheckCircle2} />
          <StatCard label="Audit Log Events" value={String(store.auditEvents.length)} icon={Activity} />
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <h3 className="font-semibold text-slate-900">Compliance Packet Queue</h3>
          {store.transactions.map((tx) => {
            const review = store.reviews.find((r) => r.transactionId === tx.id);
            const docs = store.documents.filter((d) => d.transactionId === tx.id);
            const signed = docs.filter((d) => d.esignStatus === 'SIGNED').length;
            return (
              <div key={tx.id} className="p-3.5 rounded-lg border border-slate-200 flex flex-wrap justify-between items-center gap-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">{tx.transactionNumber} — {tx.propertyAddress || 'Deal'}</p>
                  <p className="text-xs text-slate-500">
                    Signed Docs: {signed}/{docs.length} • Review: {review?.reviewStatus || 'PENDING_REVIEW'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => store.setSelectedTxId(tx.id)}
                    className="text-xs border border-slate-300 px-3 py-1.5 rounded-md hover:bg-slate-50 font-medium"
                  >
                    Inspect Packet
                  </button>
                  <button
                    onClick={() => void store.reviewTransactionCompliance(tx.id, 'APPROVED')}
                    className="text-xs bg-emerald-700 text-white px-3 py-1.5 rounded-md hover:bg-emerald-800"
                  >
                    Approve Packet
                  </button>
                  <button
                    onClick={() => void store.reviewTransactionCompliance(tx.id, 'REVISION_REQUESTED')}
                    className="text-xs bg-amber-600 text-white px-3 py-1.5 rounded-md hover:bg-amber-700"
                  >
                    Request Revision
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <h3 className="font-semibold text-slate-900">Immutable Compliance Audit Trail</h3>
          <DataTable data={store.auditEvents} columns={auditColumns} searchPlaceholder="Filter audit events..." pageSize={5} />
        </div>
      </div>
    );
  }

  if (role === 'Finance User') {
    const payoutColumns: ColumnDef<PayoutItem, any>[] = [
      { accessorKey: 'payoutReference', header: 'Ref #' },
      {
        accessorKey: 'recipientName',
        header: 'Recipient',
        cell: ({ row }) => row.original.recipientName || 'Agent Recipient',
      },
      {
        accessorKey: 'planName',
        header: 'Commission Plan',
        cell: ({ row }) => row.original.planName || 'Standard Split',
      },
      {
        accessorKey: 'amount',
        header: 'Net Agent Payout',
        cell: ({ row }) => <span className="font-semibold text-slate-900">${Number(row.original.amount).toLocaleString()}</span>,
      },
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
        id: 'actions',
        header: 'Maker-Checker',
        cell: ({ row }) =>
          row.original.approvalStatus !== 'APPROVED' ? (
            <button
              onClick={() => void store.approvePayout(row.original.id)}
              className="text-xs bg-slate-900 text-white px-3 py-1.5 rounded-md hover:bg-slate-800"
            >
              Approve Payout
            </button>
          ) : (
            <span className="text-xs text-emerald-700 font-semibold">Disbursed</span>
          ),
      },
    ];

    const splitPieData = [
      { name: 'Net Agent Payouts', value: store.payouts.reduce((a, p) => a + Number(p.amount || 0), 0) || 48500 },
      { name: 'Brokerage Retained', value: store.payouts.reduce((a, p) => a + Number(p.brokerageAmount || 0), 0) || 12125 },
    ];

    return (
      <div className="space-y-6" data-testid="dashboard-finance">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Pending Payout Approvals" value={String(pendingPayouts.length)} icon={DollarSign} accent="text-amber-700" />
          <StatCard label="Approved Agent Payouts" value={`$${approvedTotal.toLocaleString()}`} icon={CheckCircle2} accent="text-emerald-700" />
          <StatCard label="Active Commission Plans" value={String(store.plans.length)} icon={Activity} />
          <StatCard label="Pipeline GCI Exposure" value={`$${Math.round(totalVolume * 0.025).toLocaleString()}`} icon={Building2} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-slate-900">Maker-Checker Payout Ledger</h3>
              <button onClick={() => store.setTab('commissions')} className="text-xs text-teal-700 font-semibold hover:underline">
                Open Split Calculator →
              </button>
            </div>
            <DataTable data={store.payouts} columns={payoutColumns} searchPlaceholder="Search payouts by ref, recipient..." />
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="font-semibold text-slate-900 mb-3">Gross-to-Net Allocation</h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={splitPieData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={4}>
                    {splitPieData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: any) => `$${Number(val).toLocaleString()}`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (role === 'Office Manager') {
    const expiring = store.licenses.filter((l) => l.status !== 'ACTIVE');
    return (
      <div className="space-y-6" data-testid="dashboard-office">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Active Offices" value={String(store.offices.length)} icon={Building2} />
          <StatCard label="Onboarded Agents" value={String(store.agents.length)} icon={Users} />
          <StatCard label="Expiring / Flagged Licenses" value={String(expiring.length)} icon={ShieldAlert} accent="text-amber-700" />
          <StatCard label="Office Deal Volume" value={`$${(totalVolume / 1_000_000).toFixed(2)}M`} icon={DollarSign} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {store.offices.map((o) => (
            <div key={o.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex justify-between items-center">
              <div>
                <p className="text-xs font-mono text-teal-700 font-semibold">{o.officeCode} • {o.region}</p>
                <p className="text-base font-bold text-slate-900 mt-0.5">{o.name}</p>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-medium">{o.status}</span>
            </div>
          ))}
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="font-semibold text-slate-900">Agent Roster & License Radar</h3>
            <button onClick={() => store.setTab('backoffice')} className="text-xs text-teal-700 font-semibold hover:underline">
              Onboard Agent / Register License →
            </button>
          </div>
          {store.agents.map((a) => {
            const lic = store.licenses.find((l) => l.agentId === a.id);
            return (
              <div key={a.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center text-sm">
                <div>
                  <p className="font-medium text-slate-900">{a.firstName} {a.lastName} ({a.email})</p>
                  <p className="text-xs text-slate-500">
                    {lic ? `${lic.stateCode} ${lic.licenseNumber} • Expires ${lic.expirationDate}` : 'No license linked'}
                  </p>
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${lic?.status === 'EXPIRING_SOON' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                  {lic?.status || a.status}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (role === 'Agent') {
    return (
      <div className="space-y-6" data-testid="dashboard-agent">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Active Listings" value={String(store.properties.length)} icon={Building2} />
          <StatCard label="Buyer Offers" value={String(store.offers.length)} icon={DollarSign} />
          <StatCard label="Docs Awaiting E-Sign" value={String(unsignedDocs.length)} icon={FileWarning} accent="text-amber-700" />
          <StatCard label="Payouts Tracked" value={String(store.payouts.length)} icon={CheckCircle2} accent="text-emerald-700" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="font-semibold text-slate-900">Pending E-Sign Documents</h3>
            {store.documents.map((d) => (
              <div key={d.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center text-sm">
                <div>
                  <p className="font-medium text-slate-900">{d.fileName}</p>
                  <p className="text-xs text-slate-500">{d.documentType} • {d.esignStatus}</p>
                </div>
                {d.esignStatus !== 'SIGNED' && (
                  <button onClick={() => void store.signDocument(d.id)} className="text-xs bg-teal-700 text-white px-3 py-1.5 rounded-md">
                    Sign Now
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="font-semibold text-slate-900">Incoming Offers</h3>
            {store.offers.map((o) => (
              <div key={o.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center text-sm">
                <div>
                  <p className="font-medium text-slate-900">{o.streetAddress}</p>
                  <p className="text-xs text-slate-500">Buyer: {o.buyerName} • ${Number(o.offerAmount).toLocaleString()} ({o.status})</p>
                </div>
                {o.status !== 'ACCEPTED' && (
                  <button onClick={() => void store.acceptOffer(o.id)} className="text-xs bg-slate-900 text-white px-3 py-1.5 rounded-md">
                    Accept Offer
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Managing Broker & Administrator Executive / Platform Dashboards
  const chartData = [
    { stage: 'Open', count: store.transactions.filter((t) => t.status === 'OPEN').length },
    { stage: 'In Review', count: store.transactions.filter((t) => t.status === 'IN_REVIEW').length },
    { stage: 'Closed', count: store.transactions.filter((t) => t.status === 'CLOSED').length },
  ];

  return (
    <div className="space-y-6" data-testid={role === 'Administrator' ? 'dashboard-admin' : 'dashboard-managing'}>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Brokerage Volume" value={`$${(totalVolume / 1_000_000).toFixed(2)}M`} icon={DollarSign} />
        <StatCard label="Active Transactions" value={String(store.transactions.length)} icon={Clock} />
        <StatCard label="Pending Payouts" value={String(pendingPayouts.length)} icon={CheckCircle2} accent="text-teal-700" />
        <StatCard
          label={role === 'Administrator' ? 'Healthy Services' : 'Licensed Agents'}
          value={role === 'Administrator' ? `${store.serviceHealth.filter((s) => s.status === 'HEALTHY').length}/${store.serviceHealth.length || 7}` : String(store.agents.length)}
          icon={role === 'Administrator' ? Server : Users}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="font-semibold text-slate-900 mb-4">Transaction Pipeline Distribution</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="stage" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#0f766e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <h3 className="font-semibold text-slate-900">Recent Audit Activity</h3>
          <DataTable data={store.auditEvents} columns={auditColumns} searchPlaceholder="Search audit events..." pageSize={4} />
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <h3 className="font-semibold text-slate-900">Brokerage Transaction Ledger</h3>
        <DataTable data={store.transactions} columns={txColumns} searchPlaceholder="Search deals..." onRowClick={(tx) => store.setSelectedTxId(tx.id)} />
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, accent = 'text-slate-900' }: { label: string; value: string; icon: React.ComponentType<{ className?: string }>; accent?: string }) {
  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
      <div>
        <p className="text-xs font-medium text-slate-500 uppercase">{label}</p>
        <p className={`text-2xl font-bold mt-1 ${accent}`}>{value}</p>
      </div>
      <Icon className="w-6 h-6 text-slate-400" />
    </div>
  );
}
