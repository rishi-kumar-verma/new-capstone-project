describe('BrokerFlow Nexus Login, Register & Role-Based Dashboard Flow', () => {
  it('registers a new Finance User, logs in, and approves payout', () => {
    cy.visit('/');
    cy.get('[data-testid="auth-tab-register"]').click();
    cy.get('input[placeholder="Jordan"]').type('Jordan');
    cy.get('input[placeholder="Lee"]').type('Lee');
    cy.get('[data-testid="register-role"]').select('Finance User');
    cy.get('input[placeholder="jordan.lee@brokerage.com"]').type(`jordan.${Date.now()}@brokerage.com`);
    cy.get('input[placeholder="••••••••"]').type('SecurePass2026!');
    cy.get('[data-testid="register-submit"]').click();

    cy.get('[data-testid="dashboard-finance"]').should('be.visible');
    cy.contains('Approve Payout').first().click();
    cy.get('[data-testid="logout-button"]').click();
    cy.get('[data-testid="login-submit"]').should('be.visible');
  });
});
