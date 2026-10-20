import {
  ConstructionStatus,
  FranchiseeStatus,
  ProspectSource,
  ProspectStage,
} from "@/enums";
import type { MockDatabase } from "@/types/domain";
import { shiftDate } from "@/utils/format";
import { DEMO_TODAY } from "@/config/demo";
import { createAdminFixtures } from "./adminFixtures";
const people = [
  "Maria Santos",
  "Jose Reyes",
  "Ana Villanueva",
  "Carlos Mendoza",
  "Liza Cruz",
  "Ramon Dela Cruz",
  "Precious Tan",
  "Paolo Garcia",
  "Sofia Navarro",
  "Miguel Ramos",
  "Isabel Aquino",
  "Gabriel Lim",
  "Elena Castillo",
  "Marco Bautista",
  "Camille Flores",
  "Diego Santiago",
  "Patricia Torres",
  "Adrian Lopez",
];
const cities = [
  "Quezon City",
  "Makati",
  "Cebu City",
  "Davao City",
  "Pasig",
  "Iloilo City",
  "Antipolo",
  "Lucena",
  "Boac",
];
export function createFixtures(): MockDatabase {
  const provinces = [
    "Metro Manila",
    "Metro Manila",
    "Cebu",
    "Davao del Sur",
    "Metro Manila",
    "Iloilo",
    "Rizal",
    "Quezon",
    "Marinduque",
  ];
  const franchisees = people.map((name, i) => ({
    id: "owner-" + (i + 1),
    name,
    email: name.toLowerCase().replaceAll(" ", ".") + "@example.com",
    phone: "+63 917 " + String(1000000 + i),
    city: cities[i % cities.length],
    province: provinces[i % cities.length],
    status:
      i === 3
        ? FranchiseeStatus.Inactive
        : i % 5 === 1
          ? FranchiseeStatus.AtRisk
          : FranchiseeStatus.Active,
    startedOn: "202" + (i % 5) + "-03-15",
    contractEndsOn: shiftDate(DEMO_TODAY, i === 3 ? -8 : 12 + i * 17),
    lastOrderOn:
      i === 3
        ? shiftDate(DEMO_TODAY, -132)
        : shiftDate(DEMO_TODAY, -(i * 3 + 2)),
    outstandingBalance: i % 3 === 0 ? 0 : 1500 * (i + 1),
  }));
  const branches = franchisees.flatMap((owner, i) =>
    Array.from({ length: i % 6 === 0 ? 3 : 1 }, (_, n) => ({
      id: "branch-" + i + "-" + n,
      franchiseeId: owner.id,
      name: owner.city + (n === 0 ? " Main" : n === 1 ? " North" : " South"),
      city: owner.city,
      province: owner.province,
      status: owner.status,
      openedOn: owner.startedOn,
    })),
  );
  const stages = Object.values(ProspectStage),
    sources = Object.values(ProspectSource);
  const prospects = [
    "Dante Villanueva",
    "Glenda Pascual",
    "Roberto Bautista",
    "Mia Mendoza",
    "Carlo Perez",
    "Angela Diaz",
    "Luis Mercado",
    "Nicole Chua",
    "Rafael Cruz",
    "Bianca Reyes",
    "Enzo Tan",
    "Julia Santos",
    "Andrei Lim",
    "Maxine Ramos",
    "Leo Flores",
  ].map((name, i) => ({
    id: "prospect-" + (i + 1),
    name,
    email: name.toLowerCase().replaceAll(" ", ".") + "@example.com",
    phone: "+63 918 " + String(2000000 + i),
    city: cities[i % cities.length],
    source: sources[i % sources.length],
    stage: stages[i % stages.length],
    nextFollowUpOn: shiftDate(DEMO_TODAY, i - 3),
    notes:
      i % 2
        ? "Site documents received. Arrange the next follow-up with the applicant."
        : "Interested in opening a neighborhood branch. Preferred site is under review.",
  }));
  const construction = Array.from({ length: 10 }, (_, i) => {
    const owner = franchisees[i],
      branch = branches.find((b) => b.franchiseeId === owner.id)!;
    const status =
      i < 4
        ? ConstructionStatus.Ongoing
        : i < 8
          ? ConstructionStatus.Upcoming
          : ConstructionStatus.Completed;
    return {
      id: "build-" + (i + 1),
      franchiseeId: owner.id,
      branchId: branch.id,
      title: branch.name + (i % 3 === 0 ? " · Renovation" : " · New branch"),
      startDate: shiftDate(
        DEMO_TODAY,
        i < 4 ? -18 + i * 3 : i < 8 ? 3 + (i - 4) * 8 : -50,
      ),
      endDate: shiftDate(
        DEMO_TODAY,
        i < 4 ? 5 + i * 4 : i < 8 ? 25 + (i - 4) * 8 : -10,
      ),
      status,
      progress: i < 4 ? 35 + i * 15 : i < 8 ? 0 : 100,
      contractor:
        i % 2 ? "Partner contractor · South team" : "In-house · Menard",
      notes:
        "Site preparation, equipment installation, and final inspection. Schedule coordinated with the franchise owner.",
    };
  });
  return {
    franchisees,
    branches,
    prospects,
    construction,
    ...createAdminFixtures(),
  };
}
