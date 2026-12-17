import assert from "node:assert/strict";

const base = "http://localhost:5001/api";
const random = `${Date.now()}`;
const customer = {
  name: "WoodCraft Test Customer",
  email: `test${random}@example.com`,
  phone: `+91${random.slice(-10).padStart(10, "0")}`,
  password: "WoodCraft7!",
  confirmPassword: "WoodCraft7!",
};

async function request(path, options = {}) {
  const response = await fetch(`${base}${path}`, options);
  const body = await response.json();
  return { response, body };
}

const register = await request("/auth/register", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(customer),
});
console.log("register", register.response.status, register.body.message);
assert.equal(register.response.status, 201, "Registration should create the account immediately.");
assert.equal(register.body.data.user.role, "CUSTOMER");
assert.equal(register.body.data.challengeId, undefined, "Registration must not create an OTP challenge.");

const setCookie = register.response.headers.get("set-cookie") || "";
assert.match(setCookie, /HttpOnly/i, "The session cookie must remain HTTP-only.");
const cookie = setCookie.split(";")[0];
assert.ok(cookie, "Registration should set the customer session cookie.");
console.log("registration session cookie", "HTTP-only cookie set");

const me = await request("/auth/me", { headers: { Cookie: cookie } });
assert.equal(me.response.status, 200);
assert.equal(me.body.data?.user?.role, "CUSTOMER");
console.log("me", me.response.status, me.body.data.user.role);

const logout = await request("/auth/logout", {
  method: "POST",
  headers: { Cookie: cookie },
});
assert.equal(logout.response.status, 200);
console.log("logout", logout.response.status, logout.body.message);

const login = await request("/auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ identity: customer.email, password: customer.password, rememberMe: false }),
});
assert.equal(login.response.status, 200);
console.log("login", login.response.status, login.body.message);

for (const account of [
  { identity: "admin@woodcraft.local", password: "WoodCraftAdmin1!" },
  { identity: "worker@woodcraft.local", password: "WoodCraftWorker1!" },
]) {
  const result = await request("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(account),
  });
  console.log(account.identity, result.response.status, result.body.data?.user?.role || result.body.message);
}

const forgot = await request("/auth/forgot-password", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ identity: customer.email }),
});
console.log("forgot", forgot.response.status, forgot.body.message);

const duplicate = await request("/auth/register", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(customer),
});
console.log("duplicate registration", duplicate.response.status, duplicate.body.message);
assert.equal(duplicate.response.status, 409);

const wrongPassword = await request("/auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ identity: customer.email, password: "WrongPassword7!" }),
});
console.log("wrong password", wrongPassword.response.status, wrongPassword.body.message);
assert.equal(wrongPassword.response.status, 401);

if (forgot.body.data?.challengeId && forgot.body.data?.devOtp) {
  const reset = await request("/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      challengeId: forgot.body.data.challengeId,
      otp: forgot.body.data.devOtp,
      password: "WoodCraftReset8!",
      confirmPassword: "WoodCraftReset8!",
    }),
  });
  console.log("reset", reset.response.status, reset.body.message);
  assert.equal(reset.response.status, 200);
}
