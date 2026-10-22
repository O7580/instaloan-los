// Seeds a couple of sample applications so the ops dashboard isn't empty.
// Run with: npm run db:seed
import { prisma } from "./db.js";
import { Status } from "./constants.js";
import { runEligibilityAndOffer } from "./bre.js";

async function main() {
  const samples = [
    {
      fullName: "Rohan Sharma",
      dateOfBirth: "1992-04-15",
      mobile: "9876543210",
      email: "rohan@example.com",
      pan: "XYZPN0000Z",
      aadhaarLast4: "4321",
      employmentType: "SALARIED",
      employerName: "Infosys Ltd",
      monthlyIncome: 85000,
      requestedAmount: 500000,
      requestedTenureMonths: 24,
    },
    {
      fullName: "Priya Nair",
      dateOfBirth: "1988-11-02",
      mobile: "9812345678",
      email: "priya@example.com",
      pan: "AMITK0002Z",
      aadhaarLast4: "1122",
      employmentType: "SELF_EMPLOYED",
      monthlyIncome: 120000,
      requestedAmount: 800000,
      requestedTenureMonths: 36,
    },
  ];

  for (const s of samples) {
    const app = await prisma.loanApplication.create({
      data: { ...s, status: Status.INITIATED },
    });
    await runEligibilityAndOffer({
      id: app.id,
      pan: s.pan,
      fullName: s.fullName,
      monthlyIncome: s.monthlyIncome,
      requestedAmount: s.requestedAmount,
      requestedTenureMonths: s.requestedTenureMonths,
    });
    console.log(`Seeded application for ${s.fullName}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
