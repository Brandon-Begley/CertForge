import { describe, expect, it } from "vitest";
import { examLabel, groupByVendor, levelRank, vendorShortName } from "./vendor-groups";

const exams = [
  { vendor: "Microsoft", cert: "Microsoft Certified: Azure Fundamentals", name: "Microsoft Azure Fundamentals" },
  { vendor: "CompTIA", cert: "CompTIA Network+", name: "CompTIA Network+" },
  { vendor: "Amazon Web Services", cert: "AWS Certified Cloud Practitioner", name: "AWS Cloud Practitioner" },
  { vendor: "CompTIA", cert: "CompTIA A+", name: "CompTIA A+ Core 1" },
  { vendor: "Acme", cert: "Acme Widget", name: "Acme Widget" },
  { vendor: "Cisco", cert: "Cisco CCNA", name: "Cisco CCNA" },
  { vendor: "CompTIA", cert: "CompTIA A+", name: "CompTIA A+ Core 2" },
];

describe("groupByVendor", () => {
  const groups = groupByVendor(exams, (e) => e.vendor, (e) => e.cert);

  it("puts known vendors first in a fixed order, others after", () => {
    expect(groups.map((g) => g.vendor)).toEqual(["CompTIA", "Cisco", "Microsoft", "Amazon Web Services", "Acme"]);
  });

  it("keeps both exams of one certification together", () => {
    const comptia = groups[0]!;
    expect(comptia.examCount).toBe(3);
    expect(comptia.certifications.map((c) => [c.name, c.exams.length])).toEqual([
      ["CompTIA Network+", 1],
      ["CompTIA A+", 2],
    ]);
    expect(comptia.slug).toBe("vendor-comptia");
    expect(groups[3]!.slug).toBe("vendor-amazon-web-services");
  });
});

describe("labels", () => {
  it("names the exam within its certification", () => {
    expect(examLabel("CompTIA A+ Core 1", "CompTIA A+")).toBe("Core 1");
    expect(examLabel("CompTIA Network+", "CompTIA Network+")).toBe("");
    expect(examLabel("Something else", "CompTIA A+")).toBe("Something else");
  });

  it("shortens long vendor names", () => {
    expect(vendorShortName("Amazon Web Services")).toBe("AWS");
    expect(vendorShortName("Cisco")).toBe("Cisco");
  });
});

describe("levelRank", () => {
  it("puts entry-level certifications first", () => {
    const levels = ["Associate", "Expert", "Fundamentals", undefined, "Professional", "Core"];
    expect([...levels].sort((a, b) => levelRank(a) - levelRank(b))).toEqual(["Fundamentals", "Core", "Associate", "Professional", "Expert", undefined]);
  });
});
