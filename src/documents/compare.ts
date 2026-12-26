/** Ignores capitals, spaces and punctuation: "Harborline Electric, LLC" is "Harborline Electric LLC". */
export function sameText(a: string, b: string): boolean {
  return simplify(a) === simplify(b);
}

function simplify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}
