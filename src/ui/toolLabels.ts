/** Name shown for each tool of the agent, in the usual order of a review. */
export const TOOL_LABELS: Record<string, string> = {
  read_pay_app: "Read the pay application",
  get_lien_waivers: "Read the lien waivers",
  get_subcontract: "Read the contract in Procore",
  get_billing_history: "Read past billing in Procore",
  find_change_orders: "Look for change orders in Procore",
  check_insurance: "Check the insurance certificate",
  submit_findings: "Submit the findings",
};

export function toolLabel(name: string): string {
  return TOOL_LABELS[name] ?? name;
}
