export enum AuthAccess {
  DashboardView = "dashboard.view",
  FranchiseesView = "franchisees.view",
  FranchiseesCreate = "franchisees.create",
  FranchiseesEdit = "franchisees.edit",
  ProspectsView = "prospects.view",
  ProspectsCreate = "prospects.create",
  ProspectsEdit = "prospects.edit",
  ConstructionView = "construction.view",
  ConstructionCreate = "construction.create",
  ConstructionEdit = "construction.edit",
  BillingView = "billing.view",
  InvoicesView = "invoices.view",
  InvoicesCreate = "invoices.create",
  InvoicesEdit = "invoices.edit",
  OrderRequestsView = "orderRequests.view",
  OrderRequestsApprove = "orderRequests.approve",
  RoyaltyView = "royalty.view",
  RoyaltyEdit = "royalty.edit",
  OrderPortalView = "orderPortal.view",
  OrderPortalCreate = "orderPortal.create",
  InventoryView = "inventory.view",
  InventoryEdit = "inventory.edit",
  StockCheckView = "stockCheck.view",
  StockCheckCreate = "stockCheck.create",
  MovementReportView = "movementReport.view",
  MovementReportExport = "movementReport.export",
  AdministrationView = "administration.view",
  UsersView = "users.view",
  UsersCreate = "users.create",
  UsersEdit = "users.edit",
  UserAccessEdit = "userAccess.manage",
}
export enum FranchiseeStatus {
  Active = "active",
  AtRisk = "at_risk",
  Inactive = "inactive",
}
export enum ProspectStage {
  Inquiry = "inquiry",
  Survey = "survey",
  Approval = "approval",
  ContractSigning = "contract_signing",
  Construction = "construction",
}
export enum ProspectSource {
  Website = "website",
  Viber = "viber",
  Call = "call",
  Office = "office",
  Messenger = "messenger",
}
export enum ConstructionStatus {
  Upcoming = "upcoming",
  Ongoing = "ongoing",
  Completed = "completed",
}
export enum MockScenario {
  Normal = "normal",
  Empty = "empty",
  Error = "error",
}
