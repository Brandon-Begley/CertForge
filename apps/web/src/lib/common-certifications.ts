/**
 * Common certifications offered as one-click choices during onboarding ("certifications you already
 * hold"). Names only — used to tailor the study plan, never shown as endorsements. IDs are stable; add
 * new entries at the end of a group and never reuse an ID.
 */
export interface CommonCertification {
  id: string;
  name: string;
}

export const COMMON_CERTIFICATION_GROUPS: { vendor: string; items: CommonCertification[] }[] = [
  {
    vendor: "CompTIA",
    items: [
      { id: "comptia-tech-plus", name: "CompTIA Tech+ / ITF+" },
      { id: "comptia-a-plus", name: "CompTIA A+" },
      { id: "comptia-network-plus", name: "CompTIA Network+" },
      { id: "comptia-security-plus", name: "CompTIA Security+" },
      { id: "comptia-linux-plus", name: "CompTIA Linux+" },
      { id: "comptia-server-plus", name: "CompTIA Server+" },
      { id: "comptia-cloud-plus", name: "CompTIA Cloud+" },
      { id: "comptia-cysa-plus", name: "CompTIA CySA+" },
    ],
  },
  {
    vendor: "Cisco",
    items: [
      { id: "cisco-ccst", name: "Cisco CCST" },
      { id: "cisco-ccna", name: "Cisco CCNA" },
      { id: "cisco-ccnp", name: "Cisco CCNP" },
    ],
  },
  {
    vendor: "Microsoft",
    items: [
      { id: "ms-az-900", name: "Azure Fundamentals (AZ-900)" },
      { id: "ms-az-104", name: "Azure Administrator (AZ-104)" },
    ],
  },
  {
    vendor: "AWS",
    items: [
      { id: "aws-ccp", name: "AWS Cloud Practitioner" },
      { id: "aws-saa", name: "AWS Solutions Architect – Associate" },
    ],
  },
  {
    vendor: "Security",
    items: [
      { id: "isc2-cc", name: "ISC2 CC" },
      { id: "isc2-sscp", name: "ISC2 SSCP" },
      { id: "isc2-cissp", name: "ISC2 CISSP" },
    ],
  },
  {
    vendor: "Other",
    items: [
      { id: "google-it-support", name: "Google IT Support Certificate" },
      { id: "lpi-linux-essentials", name: "LPI Linux Essentials" },
      { id: "redhat-rhcsa", name: "Red Hat RHCSA" },
    ],
  },
];

export const COMMON_CERTIFICATIONS = new Map(COMMON_CERTIFICATION_GROUPS.flatMap((g) => g.items.map((c) => [c.id, c.name] as const)));
