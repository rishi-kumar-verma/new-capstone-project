// Local Node dev adapters for the 3 Go services (transaction-go, property-go, backoffice-go)
// Used by scripts/dev-local.mjs ONLY when `go` toolchain is unavailable on the host OS.
// In Podman/Docker or when Go is installed, the real Go services run instead.
import http from 'node:http';
import crypto from 'node:crypto';

const readBody = (req) => new Promise((resolve, reject) => {
  let raw = '';
  req.on('data', (c) => { raw += c; });
  req.on('end', () => {
    try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { reject(e); }
  });
});

const send = (res, status, data) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
};

export function startTransactionAdapter(port = 5002) {
  const txId = '99999999-9999-9999-9999-999999999901';
  const tx2Id = '99999999-9999-9999-9999-999999999902';
  const transactions = [
    {
      id: txId,
      transactionNumber: 'TX-2026-0001',
      propertyId: '77777777-7777-7777-7777-777777777701',
      propertyAddress: '2140 Pacific Heights Blvd, San Francisco, CA',
      listingId: '88888888-8888-8888-8888-888888888801',
      coordinatorId: '22222222-2222-2222-2222-222222222202',
      officeId: '33333333-3333-3333-3333-333333333301',
      acceptedOfferAmount: 2425000,
      contractDate: '2026-12-01',
      targetCloseDate: '2027-01-15',
      status: 'IN_REVIEW',
      createdAt: new Date().toISOString()
    },
    {
      id: tx2Id,
      transactionNumber: 'TX-2026-0002',
      propertyId: '77777777-7777-7777-7777-777777777702',
      propertyAddress: '455 Mercer Street Apt 8B, New York, NY',
      listingId: '88888888-8888-8888-8888-888888888802',
      coordinatorId: '22222222-2222-2222-2222-222222222202',
      officeId: '33333333-3333-3333-3333-333333333302',
      acceptedOfferAmount: 1890000,
      contractDate: '2026-12-05',
      targetCloseDate: '2027-01-28',
      status: 'OPEN',
      createdAt: new Date().toISOString()
    }
  ];
  const milestones = [
    { id: 'aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaa1', transactionId: txId, milestoneType: 'Earnest Money Deposit', dueDate: '2026-12-04', status: 'COMPLETED', notes: 'Wire verified by escrow' },
    { id: 'aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaa2', transactionId: txId, milestoneType: 'Property Inspection Contingency', dueDate: '2026-12-14', status: 'IN_PROGRESS', notes: 'Inspector scheduled' },
    { id: 'aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaa3', transactionId: txId, milestoneType: 'Broker Compliance Sign-Off', dueDate: '2027-01-05', status: 'PENDING', notes: '' },
    { id: 'aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaa4', transactionId: tx2Id, milestoneType: 'Earnest Money Deposit', dueDate: '2026-12-18', status: 'PENDING', notes: '' }
  ];

  const srv = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/healthz') return send(res, 200, { service: 'transaction-go (local-adapter)', status: 'HEALTHY' });
    if (req.method === 'GET' && url.pathname === '/transactions') {
      const status = url.searchParams.get('status');
      const items = status ? transactions.filter((t) => t.status === status) : transactions;
      return send(res, 200, { items, count: items.length });
    }
    if (req.method === 'POST' && url.pathname === '/transactions') {
      const body = await readBody(req);
      const id = crypto.randomUUID();
      const tx = {
        id,
        transactionNumber: `TX-2026-${String(transactions.length + 1).padStart(4, '0')}`,
        propertyId: body.propertyId || crypto.randomUUID(),
        propertyAddress: body.propertyAddress || 'New Property Deal',
        listingId: body.listingId || crypto.randomUUID(),
        coordinatorId: body.coordinatorId || '22222222-2222-2222-2222-222222222202',
        officeId: body.officeId || '33333333-3333-3333-3333-333333333301',
        acceptedOfferAmount: Number(body.acceptedOfferAmount || 0),
        contractDate: new Date().toISOString().slice(0, 10),
        targetCloseDate: body.targetCloseDate || '2027-02-15',
        status: 'OPEN',
        createdAt: new Date().toISOString()
      };
      transactions.unshift(tx);
      const createdMs = [
        { id: crypto.randomUUID(), transactionId: id, milestoneType: 'Earnest Money Deposit', dueDate: tx.targetCloseDate, status: 'PENDING', notes: '' },
        { id: crypto.randomUUID(), transactionId: id, milestoneType: 'Property Inspection Contingency', dueDate: tx.targetCloseDate, status: 'PENDING', notes: '' },
        { id: crypto.randomUUID(), transactionId: id, milestoneType: 'Broker Compliance Sign-Off', dueDate: tx.targetCloseDate, status: 'PENDING', notes: '' }
      ];
      milestones.unshift(...createdMs);
      return send(res, 201, { transaction: tx, milestones: createdMs });
    }
    const txGet = url.pathname.match(/^\/transactions\/([^/]+)$/);
    if (req.method === 'GET' && txGet) {
      const tx = transactions.find((t) => t.id === txGet[1]);
      if (!tx) return send(res, 404, { error: 'transaction not found' });
      return send(res, 200, { transaction: tx, milestones: milestones.filter((m) => m.transactionId === tx.id) });
    }
    if (req.method === 'GET' && url.pathname === '/milestones') {
      return send(res, 200, { items: milestones });
    }
    const msPatch = url.pathname.match(/^\/milestones\/([^/]+)$/);
    if (req.method === 'PATCH' && msPatch) {
      const m = milestones.find((x) => x.id === msPatch[1]);
      if (!m) return send(res, 404, { error: 'milestone not found' });
      const body = await readBody(req);
      m.status = body.status || 'COMPLETED';
      if (body.notes) m.notes = body.notes;
      return send(res, 200, m);
    }
    const closeMatch = url.pathname.match(/^\/transactions\/([^/]+)\/close$/);
    if (req.method === 'POST' && closeMatch) {
      const tx = transactions.find((t) => t.id === closeMatch[1]);
      if (!tx) return send(res, 404, { error: 'transaction not found' });
      const open = milestones.filter((m) => m.transactionId === tx.id && m.status !== 'COMPLETED' && m.status !== 'WAIVED');
      if (open.length > 0) return send(res, 409, { error: `milestone "${open[0].milestoneType}" is still ${open[0].status}` });
      tx.status = 'CLOSED';
      return send(res, 200, tx);
    }
    return send(res, 404, { error: 'not found' });
  });
  srv.listen(port, () => console.log(`[transaction-go-adapter] listening on :${port}`));
  return srv;
}

export function startPropertyAdapter(port = 5004) {
  const properties = [
    { id: '77777777-7777-7777-7777-777777777701', mlsNumber: 'MLS-884120', streetAddress: '2140 Pacific Heights Blvd', city: 'San Francisco', state: 'CA', postalCode: '94115', propertyType: 'Single Family', bedrooms: 4, bathrooms: 3.5, squareFeet: 3150, listingPrice: 2450000, status: 'UNDER_CONTRACT' },
    { id: '77777777-7777-7777-7777-777777777702', mlsNumber: 'MLS-992310', streetAddress: '455 Mercer Street Apt 8B', city: 'New York', state: 'NY', postalCode: '10013', propertyType: 'Condominium', bedrooms: 2, bathrooms: 2.0, squareFeet: 1680, listingPrice: 1890000, status: 'ACTIVE' }
  ];
  const listings = [
    { id: '88888888-8888-8888-8888-888888888801', propertyId: '77777777-7777-7777-7777-777777777701', listingAgentId: '55555555-5555-5555-5555-555555555501', listDate: '2026-11-01', expirationDate: '2027-05-01', status: 'UNDER_CONTRACT' },
    { id: '88888888-8888-8888-8888-888888888802', propertyId: '77777777-7777-7777-7777-777777777702', listingAgentId: '55555555-5555-5555-5555-555555555502', listDate: '2026-11-15', expirationDate: '2027-05-15', status: 'ACTIVE' }
  ];
  const offers = [
    { id: 'o1', listingId: '88888888-8888-8888-8888-888888888802', propertyId: '77777777-7777-7777-7777-777777777702', streetAddress: '455 Mercer Street Apt 8B', buyerName: 'Evelyn Park', offerAmount: 1875000, status: 'SUBMITTED', submittedAt: new Date().toISOString() }
  ];

  const srv = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/healthz') return send(res, 200, { service: 'property-go (local-adapter)', status: 'HEALTHY' });
    if (req.method === 'GET' && url.pathname === '/properties') return send(res, 200, { items: properties, count: properties.length });
    if (req.method === 'POST' && url.pathname === '/properties') {
      const body = await readBody(req);
      const p = {
        id: crypto.randomUUID(),
        mlsNumber: body.mlsNumber || `MLS-${Math.floor(100000 + Math.random() * 899999)}`,
        streetAddress: body.streetAddress,
        city: body.city || 'San Francisco',
        state: body.state || 'CA',
        postalCode: body.postalCode || '94115',
        propertyType: body.propertyType || 'Single Family',
        bedrooms: Number(body.bedrooms || 3),
        bathrooms: Number(body.bathrooms || 2),
        squareFeet: Number(body.squareFeet || 2100),
        listingPrice: Number(body.listingPrice || 0),
        status: 'ACTIVE'
      };
      properties.unshift(p);
      return send(res, 201, p);
    }
    if (req.method === 'GET' && url.pathname === '/listings') return send(res, 200, { items: listings, count: listings.length });
    if (req.method === 'POST' && url.pathname === '/listings') {
      const body = await readBody(req);
      const l = {
        id: crypto.randomUUID(),
        propertyId: body.propertyId,
        listingAgentId: body.listingAgentId || '55555555-5555-5555-5555-555555555501',
        listDate: new Date().toISOString().slice(0, 10),
        expirationDate: body.expirationDate || '2027-06-30',
        status: 'ACTIVE'
      };
      listings.unshift(l);
      return send(res, 201, l);
    }
    if (req.method === 'GET' && url.pathname === '/offers') return send(res, 200, { items: offers });
    if (req.method === 'POST' && url.pathname === '/offers') {
      const body = await readBody(req);
      const prop = properties.find((p) => p.id === body.propertyId);
      const o = {
        id: crypto.randomUUID(),
        listingId: body.listingId || crypto.randomUUID(),
        propertyId: body.propertyId || '',
        streetAddress: prop ? prop.streetAddress : body.streetAddress || 'Property Listing',
        buyerName: body.buyerName || 'Sample Buyer',
        offerAmount: Number(body.offerAmount || 0),
        status: 'SUBMITTED',
        submittedAt: new Date().toISOString()
      };
      offers.unshift(o);
      return send(res, 201, o);
    }
    const acceptMatch = url.pathname.match(/^\/offers\/([^/]+)\/accept$/);
    if (req.method === 'POST' && acceptMatch) {
      const o = offers.find((x) => x.id === acceptMatch[1]);
      if (!o) return send(res, 404, { error: 'offer not found' });
      o.status = 'ACCEPTED';
      const prop = properties.find((p) => p.id === o.propertyId);
      if (prop) prop.status = 'UNDER_CONTRACT';
      return send(res, 200, o);
    }
    return send(res, 404, { error: 'not found' });
  });
  srv.listen(port, () => console.log(`[property-go-adapter] listening on :${port}`));
  return srv;
}

export function startBackOfficeAdapter(port = 5007) {
  const offices = [
    { id: '33333333-3333-3333-3333-333333333301', officeCode: 'SF-HQ', name: 'San Francisco Flagship', region: 'West Coast', status: 'ACTIVE' },
    { id: '33333333-3333-3333-3333-333333333302', officeCode: 'NYC-SOHO', name: 'Manhattan SoHo Brokerage', region: 'Northeast', status: 'ACTIVE' }
  ];
  const agents = [
    { id: '55555555-5555-5555-5555-555555555501', officeId: '33333333-3333-3333-3333-333333333301', officeName: 'San Francisco Flagship', firstName: 'Sophia', lastName: 'Alvarez', email: 'agent@brokerflow.dev', hireDate: '2024-03-15', status: 'ACTIVE' },
    { id: '55555555-5555-5555-5555-555555555502', officeId: '33333333-3333-3333-3333-333333333302', officeName: 'Manhattan SoHo Brokerage', firstName: 'Liam', lastName: 'Kowalski', email: 'liam.k@brokerflow.dev', hireDate: '2023-11-01', status: 'ACTIVE' }
  ];
  const licenses = [
    { id: '66666666-6666-6666-6666-666666666601', agentId: '55555555-5555-5555-5555-555555555501', licenseNumber: 'DRE-02198452', stateCode: 'CA', issueDate: '2024-01-10', expirationDate: '2028-01-10', status: 'ACTIVE' },
    { id: '66666666-6666-6666-6666-666666666602', agentId: '55555555-5555-5555-5555-555555555502', licenseNumber: 'NY-1040138821', stateCode: 'NY', issueDate: '2023-06-01', expirationDate: '2026-12-30', status: 'EXPIRING_SOON' }
  ];

  const srv = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/healthz') return send(res, 200, { service: 'backoffice-go (local-adapter)', status: 'HEALTHY' });
    if (req.method === 'GET' && url.pathname === '/offices') return send(res, 200, { items: offices });
    if (req.method === 'GET' && url.pathname === '/agents') return send(res, 200, { items: agents });
    if (req.method === 'POST' && url.pathname === '/agents') {
      const body = await readBody(req);
      const office = offices.find((o) => o.id === body.officeId) || offices[0];
      const a = {
        id: crypto.randomUUID(),
        officeId: office.id,
        officeName: office.name,
        firstName: body.firstName,
        lastName: body.lastName || 'Agent',
        email: body.email,
        hireDate: new Date().toISOString().slice(0, 10),
        status: 'ACTIVE'
      };
      agents.unshift(a);
      if (body.licenseNumber) {
        licenses.unshift({
          id: crypto.randomUUID(),
          agentId: a.id,
          licenseNumber: body.licenseNumber,
          stateCode: body.stateCode || 'CA',
          issueDate: new Date().toISOString().slice(0, 10),
          expirationDate: '2028-12-31',
          status: 'ACTIVE'
        });
      }
      return send(res, 201, a);
    }
    if (req.method === 'GET' && url.pathname === '/licenses') return send(res, 200, { items: licenses });
    if (req.method === 'POST' && url.pathname === '/licenses') {
      const body = await readBody(req);
      const l = { id: crypto.randomUUID(), ...body, status: 'ACTIVE' };
      licenses.unshift(l);
      return send(res, 201, l);
    }
    return send(res, 404, { error: 'not found' });
  });
  srv.listen(port, () => console.log(`[backoffice-go-adapter] listening on :${port}`));
  return srv;
}
