/** Writes $28,500 or $28,500.50: cents only when there are some. */
export function usd(amount: number): string {
  return amount.toLocaleString("en-US", { style: "currency", currency: "USD", trailingZeroDisplay: "stripIfInteger" });
}
