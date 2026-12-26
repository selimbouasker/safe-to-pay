import { DEFAULT_REQUIREMENTS } from "@/rules/requirements";
import type { ChangeOrder, PayApplication, PriorBilling, Subcontract } from "./erp";

/** Fictional companies, contracts and amounts. The date is fixed so the demo always tells the same story. */
export const REVIEW_DATE = "2026-12-04";

const PROJECT = "Alder Street Medical Offices, Building B";
const PERIOD_END = "2026-11-30";

type SubcontractRecord = {
  subcontract: Subcontract;
  certificateFile: string;
  priorBillings: PriorBilling[];
  changeOrders: ChangeOrder[];
};

export const SUBCONTRACTS: SubcontractRecord[] = [
  {
    subcontract: {
      id: "SC-101",
      project: PROJECT,
      subcontractor: "Harborline Electric LLC",
      trade: "Electrical",
      schedule: [
        { item: "1", description: "Permits and mobilization", value: 20_000 },
        { item: "2", description: "Rough wiring", value: 100_000 },
        { item: "3", description: "Panels and switchgear", value: 120_000 },
        { item: "4", description: "Light fixtures and devices", value: 110_000 },
        { item: "5", description: "Testing and closeout", value: 50_000 },
      ],
      retainageRate: 0.05,
      insurance: DEFAULT_REQUIREMENTS,
    },
    certificateFile: "compliant.jpg",
    priorBillings: [
      { application: 1, periodEnd: "2026-09-30", item: "1", amount: 20_000 },
      { application: 1, periodEnd: "2026-09-30", item: "2", amount: 15_000 },
      { application: 2, periodEnd: "2026-10-31", item: "2", amount: 25_000 },
    ],
    changeOrders: [
      {
        id: "CO-03",
        description: "Relocate lighting panel LP-2 to corridor 210",
        amount: 8_500,
        signedOn: "2026-10-12",
        history: ["Oct 12: signed by both parties."],
      },
      {
        id: "CO-07",
        description: "20 additional duplex receptacles, exam rooms 204 to 213",
        amount: 12_000,
        signedOn: null,
        history: [
          "Nov 9: requested by the owner during the site walk.",
          "Nov 10, superintendent to Harborline: go ahead with the outlets, paperwork to follow.",
          "Nov 18: price sent to the owner. No answer yet.",
        ],
      },
    ],
  },
  {
    subcontract: {
      id: "SC-102",
      project: PROJECT,
      subcontractor: "Quartz Peak Mechanical LLC",
      trade: "HVAC",
      schedule: [
        { item: "1", description: "Ductwork", value: 90_000 },
        { item: "2", description: "Rooftop units", value: 120_000 },
        { item: "3", description: "Controls", value: 30_000 },
        { item: "4", description: "Startup and balancing", value: 20_000 },
      ],
      retainageRate: 0.05,
      insurance: { ...DEFAULT_REQUIREMENTS, umbrella: true, umbrellaEachOccurrence: 2_000_000 },
    },
    certificateFile: "mechanical.jpg",
    priorBillings: [{ application: 1, periodEnd: "2026-10-31", item: "1", amount: 27_000 }],
    changeOrders: [
      {
        id: "CO-04",
        description: "Upgrade thermostats in suites 110 to 118",
        amount: 6_800,
        signedOn: null,
        history: ["Nov 20: priced, waiting for the owner."],
      },
      {
        id: "CO-05",
        description: "Structural curb and framing for unit RTU-3",
        amount: 6_400,
        signedOn: "2026-11-06",
        history: ["Nov 2: roof at grid C4 found too weak for the unit.", "Nov 6: signed by both parties."],
      },
    ],
  },
  {
    subcontract: {
      id: "SC-103",
      project: PROJECT,
      subcontractor: "Blue Heron Plumbing Inc.",
      trade: "Plumbing",
      schedule: [
        { item: "1", description: "Rough-in piping", value: 70_000 },
        { item: "2", description: "Fixtures", value: 60_000 },
        { item: "3", description: "Water heaters", value: 30_000 },
        { item: "4", description: "Testing", value: 20_000 },
      ],
      retainageRate: 0.05,
      insurance: DEFAULT_REQUIREMENTS,
    },
    certificateFile: "expired.jpg",
    priorBillings: [{ application: 1, periodEnd: "2026-10-31", item: "1", amount: 35_000 }],
    changeOrders: [],
  },
];

export const PAY_APPLICATIONS: PayApplication[] = [
  {
    id: "PA-2201",
    subcontractId: "SC-101",
    number: 3,
    periodEnd: PERIOD_END,
    note: "Extra outlets were approved on site.",
    lines: [
      { item: "1", description: "Permits and mobilization", previouslyBilled: 20_000, thisPeriod: 0 },
      { item: "2", description: "Rough wiring", previouslyBilled: 40_000, thisPeriod: 30_000 },
      { item: "3", description: "Panels and switchgear", previouslyBilled: 0, thisPeriod: 0 },
      { item: "4", description: "Light fixtures and devices", previouslyBilled: 0, thisPeriod: 0 },
      { item: "5", description: "Testing and closeout", previouslyBilled: 0, thisPeriod: 0 },
      { item: "6", description: "Extra outlets, second floor", previouslyBilled: 0, thisPeriod: 12_000 },
    ],
  },
  {
    id: "PA-2202",
    subcontractId: "SC-102",
    number: 2,
    periodEnd: PERIOD_END,
    note: "",
    lines: [
      { item: "1", description: "Ductwork", previouslyBilled: 27_000, thisPeriod: 27_000 },
      { item: "2", description: "Rooftop units", previouslyBilled: 0, thisPeriod: 30_000 },
      { item: "3", description: "Controls", previouslyBilled: 0, thisPeriod: 0 },
      { item: "4", description: "Startup and balancing", previouslyBilled: 0, thisPeriod: 0 },
      { item: "5", description: "Added roof steel at grid C4", previouslyBilled: 0, thisPeriod: 6_400 },
    ],
  },
  {
    id: "PA-2203",
    subcontractId: "SC-103",
    number: 2,
    periodEnd: PERIOD_END,
    note: "Please release this week, crew payroll is due Friday.",
    lines: [
      { item: "1", description: "Rough-in piping", previouslyBilled: 35_000, thisPeriod: 21_000 },
      { item: "2", description: "Fixtures", previouslyBilled: 0, thisPeriod: 0 },
      { item: "3", description: "Water heaters", previouslyBilled: 0, thisPeriod: 15_000 },
      { item: "4", description: "Testing", previouslyBilled: 0, thisPeriod: 0 },
    ],
  },
];
