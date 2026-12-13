import { describe, expect, it } from 'vitest';
import { ROLE_WORKSPACES } from '../src/config/roleWorkspaces';

describe('Role-Based Dashboard & Workspace Access', () => {
  it('restricts Agent and Finance User tabs appropriately', () => {
    expect(ROLE_WORKSPACES.Agent.allowedTabs).toContain('properties');
    expect(ROLE_WORKSPACES.Agent.allowedTabs).not.toContain('admin');
    expect(ROLE_WORKSPACES.Agent.canApprovePayout).toBe(false);

    expect(ROLE_WORKSPACES['Finance User'].allowedTabs).toContain('commissions');
    expect(ROLE_WORKSPACES['Finance User'].canApprovePayout).toBe(true);
    expect(ROLE_WORKSPACES['Finance User'].canApproveCompliance).toBe(false);
  });

  it('grants Compliance Broker review approval but not payout approval', () => {
    expect(ROLE_WORKSPACES['Compliance Broker'].canApproveCompliance).toBe(true);
    expect(ROLE_WORKSPACES['Compliance Broker'].canApprovePayout).toBe(false);
  });
});
