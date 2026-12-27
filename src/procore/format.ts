import { z } from "zod";
import { setting } from "./client";

/** Procore sends amounts as text, such as "20000.0". */
export const amount = z.string().min(1).transform(Number).pipe(z.number());

/** Address of a page of our project on the Procore website, for the links to the sources. */
export function projectPage(path: string): string {
  const company = setting("PROCORE_COMPANY_ID");
  const project = setting("PROCORE_PROJECT_ID");
  return `https://sandbox.procore.com/webclients/host/companies/${company}/projects/${project}/tools/${path}`;
}
