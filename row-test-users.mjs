const NEXT = "http://localhost:3000";
const stamp = Date.now();
const users = [
  { email: `row.user.${stamp}@wedplan.local`, accountType: "user", name: "Row User" },
  { email: `row.vendor.${stamp}@wedplan.local`, accountType: "vendor", name: "Row Vendor" },
];
for (const u of users) {
  const res = await fetch(`${NEXT}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
    body: JSON.stringify({ name: u.name, email: u.email, password: "Test1234", accountType: u.accountType }),
  });
  console.log(u.accountType, res.status, u.email);
}
