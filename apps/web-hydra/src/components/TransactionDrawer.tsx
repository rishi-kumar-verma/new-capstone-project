import React, { useState } from 'react';
import { X, CheckCircle2, FileText, Building2, ShieldCheck, Upload } from 'lucide-react';
import { useBrokerFlowStore } from '../store/useBrokerFlowStore';
import { ROLE_WORKSPACES } from '../config/roleWorkspaces';

async function sha256File(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function TransactionDrawer() {
  const store = useBrokerFlowStore();
  const tx = store.transactions.find((t) => t.id === store.selectedTxId);
  const [section, setSection] = useState<'milestones' | 'docs' | 'partners' | 'review'>('milestones');
  const [docType, setDocType] = useState('Seller Property Disclosures');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [providerType, setProviderType] = useState('Inspection');
  const [providerName, setProviderName] = useState('Bay Area Home Inspectors');
  const [reviewComments, setReviewComments] = useState('');

  if (!tx || !store.authUser) return null;

  const ws = ROLE_WORKSPACES[store.authUser.roleName];
  const txMilestones = store.milestones.filter((m) => m.transactionId === tx.id);
  const txDocs = store.documents.filter((d) => d.transactionId === tx.id);
  const txChecks = store.checklists.filter((c) => c.transactionId === tx.id);
  const txPartners = store.partnerTasks.filter((p) => p.transactionId === tx.id);
  const latestReview = store.reviews.find((r) => r.transactionId === tx.id);

  const completedMs = txMilestones.filter((m) => m.status === 'COMPLETED' || m.status === 'WAIVED').length;
  const pct = txMilestones.length ? Math.round((completedMs / txMilestones.length) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[1px]">
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-lg font-bold">{tx.transactionNumber}</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-200 border border-teal-400/40">
                {tx.status}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              {tx.propertyAddress || 'Brokerage Transaction'} • Offer ${Number(tx.acceptedOfferAmount).toLocaleString()} • Target Close {tx.targetCloseDate}
            </p>
          </div>
          <button onClick={() => store.setSelectedTxId(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Strip */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 text-xs">
          <div className="flex-1">
            <div className="flex justify-between font-medium text-slate-700 mb-1">
              <span>Milestone Completion</span>
              <span>{completedMs}/{txMilestones.length} ({pct}%)</span>
            </div>
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-teal-600 transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <div className="text-right">
            <span className="text-slate-500 block">Compliance Review</span>
            <span className="font-semibold text-slate-900">{latestReview?.reviewStatus || 'PENDING'}</span>
          </div>
        </div>

        {/* Sub-navigation */}
        <div className="px-6 border-b border-slate-200 flex gap-4 text-xs font-semibold">
          {[
            { id: 'milestones', label: `Milestones (${txMilestones.length})` },
            { id: 'docs', label: `Documents (${txDocs.length})` },
            { id: 'partners', label: `Partners (${txPartners.length})` },
            { id: 'review', label: 'Review & Close' },
          ].map((s) => (
            <button
              key={s.id}
              onClick={() => setSection(s.id as any)}
              className={`py-3 border-b-2 transition ${
                section === s.id ? 'border-teal-700 text-teal-800' : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {section === 'milestones' && (
            <div className="space-y-3">
              {txMilestones.map((m) => (
                <div key={m.id} className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap justify-between items-center gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{m.milestoneType}</p>
                    <p className="text-xs text-slate-500">Due {m.dueDate} {m.notes ? `• ${m.notes}` : ''}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${m.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                      {m.status}
                    </span>
                    {ws.canCreateTransaction && m.status !== 'COMPLETED' && (
                      <>
                        <button
                          onClick={() => void store.updateMilestone(m.id, 'COMPLETED', 'Verified by coordinator')}
                          className="text-xs bg-teal-700 text-white px-2.5 py-1 rounded-md hover:bg-teal-800"
                        >
                          Complete
                        </button>
                        <button
                          onClick={() => void store.updateMilestone(m.id, 'WAIVED', 'Waived per addendum')}
                          className="text-xs border border-slate-300 px-2.5 py-1 rounded-md hover:bg-slate-50"
                        >
                          Waive
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {section === 'docs' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <p className="text-xs font-semibold uppercase text-slate-600">Upload Compliance Document (Client SHA-256)</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input value={docType} onChange={(e) => setDocType(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white" placeholder="Document Type" />
                  <input type="file" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} className="text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-slate-900 file:text-white" />
                </div>
                <button
                  onClick={async () => {
                    const name = selectedFile ? selectedFile.name : `${docType.toLowerCase().replace(/\s+/g, '-')}.pdf`;
                    const hash = selectedFile ? await sha256File(selectedFile) : undefined;
                    await store.uploadDocument(tx.id, docType, name, hash);
                    setSelectedFile(null);
                  }}
                  className="inline-flex items-center gap-1.5 bg-teal-700 text-white px-4 py-1.5 rounded-lg text-xs font-semibold"
                >
                  <Upload className="w-3.5 h-3.5" /> Upload & Version Document
                </button>
              </div>

              <div className="space-y-2">
                {txDocs.map((d) => (
                  <div key={d.id} className="p-3 rounded-lg border border-slate-200 flex justify-between items-center text-sm">
                    <div className="min-w-0 pr-3">
                      <p className="font-medium text-slate-900 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-teal-700" /> {d.documentType} — {d.fileName} (v{d.version})
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 truncate">SHA-256: {d.checksum}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${d.esignStatus === 'SIGNED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        {d.esignStatus}
                      </span>
                      {d.esignStatus !== 'SIGNED' && (
                        <button onClick={() => void store.signDocument(d.id)} className="text-xs bg-slate-900 text-white px-2.5 py-1 rounded-md">
                          E-Sign
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {txChecks.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <p className="text-xs font-semibold uppercase text-slate-600">Compliance Checklist</p>
                  {txChecks.map((c) => (
                    <div key={c.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center text-xs">
                      <span>{c.itemName}</span>
                      {c.completed ? (
                        <span className="text-emerald-700 font-semibold">Verified</span>
                      ) : (
                        <button onClick={() => void store.completeChecklistItem(c.id)} className="bg-teal-700 text-white px-2.5 py-1 rounded">
                          Verify
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {section === 'partners' && (
            <div className="space-y-4">
              {ws.canManagePartners && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select value={providerType} onChange={(e) => setProviderType(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm bg-white">
                    <option>Escrow</option>
                    <option>Title</option>
                    <option>Inspection</option>
                    <option>Appraisal</option>
                    <option>Mortgage</option>
                  </select>
                  <input value={providerName} onChange={(e) => setProviderName(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm bg-white" placeholder="Partner organization" />
                  <button onClick={() => void store.assignPartner(tx.id, providerType, providerName)} className="bg-teal-700 text-white rounded-lg px-3 py-1.5 text-xs font-semibold">
                    Assign Partner
                  </button>
                </div>
              )}
              {txPartners.map((pt) => (
                <div key={pt.id} className="p-3 rounded-lg border border-slate-200 flex justify-between items-center text-sm">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-slate-400" />
                    <div>
                      <p className="font-medium text-slate-900">{pt.providerType} — {pt.providerName}</p>
                      <p className="text-xs text-slate-500">Status: {pt.status}</p>
                    </div>
                  </div>
                  {ws.canManagePartners && pt.status !== 'COMPLETED' && (
                    <button onClick={() => void store.completePartnerTask(pt.id)} className="text-xs bg-slate-900 text-white px-3 py-1.5 rounded-md">
                      Complete Callback
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {section === 'review' && (
            <div className="space-y-4">
              {ws.canApproveCompliance && (
                <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="font-semibold text-sm text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-teal-700" /> Compliance Broker Decision
                  </h4>
                  <textarea
                    value={reviewComments}
                    onChange={(e) => setReviewComments(e.target.value)}
                    rows={2}
                    placeholder="Optional broker audit notes..."
                    className="w-full border border-slate-300 rounded-lg p-2.5 text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => void store.reviewTransactionCompliance(tx.id, 'APPROVED', reviewComments)}
                      className="bg-emerald-700 text-white px-4 py-2 rounded-lg text-xs font-semibold"
                    >
                      Approve Compliance Packet
                    </button>
                    <button
                      onClick={() => void store.reviewTransactionCompliance(tx.id, 'REVISION_REQUESTED', reviewComments)}
                      className="bg-amber-600 text-white px-4 py-2 rounded-lg text-xs font-semibold"
                    >
                      Request Revision
                    </button>
                  </div>
                </div>
              )}

              {ws.canCreateTransaction && tx.status !== 'CLOSED' && (
                <div className="p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold text-sm text-slate-900">Final Transaction Close Gate</h4>
                    <p className="text-xs text-slate-500">Requires all milestones completed or waived.</p>
                  </div>
                  <button
                    onClick={() => void store.closeTransaction(tx.id)}
                    className="inline-flex items-center gap-1.5 bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-semibold"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Close Transaction
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
