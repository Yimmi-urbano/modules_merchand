const test = require("node:test");
const assert = require("node:assert");
const express = require("express");

process.env.PLATFORM_ADMIN_KEY = "clave-solo-para-pruebas-locales-000000";
process.env.AUTH_DOMAINS_URL = "http://duenos.invalid/";

const realFetch = global.fetch;
global.fetch = async (url, init) => String(url).startsWith("http://duenos.invalid")
  ? new Response(JSON.stringify(init.headers.Authorization === "Bearer dueno" ? [{ domain: "a.pe" }] : []))
  : realFetch(url, init);

const Module = require("../src/models/Module");
const CentralModule = require("../src/models/CentralModule");

const catalog = [
  { nameId: "sam", title_module: "Sam", type_module: "addon", version: "1", access: "free" },
  { nameId: "woo", title_module: "WooCommerce", type_module: "store", version: "1" },
  { nameId: "yape_qr", title_module: "QR", type_module: "payment_method", version: "1" },
];
let installed = [];
const matches = (query) => (item) => Object.entries(query).every(([key, value]) => (value?.$ne ? item[key] !== value.$ne : item[key] === value));

CentralModule.find = async () => catalog;
CentralModule.findOne = async (query) => catalog.find(matches(query)) || null;
Module.find = async (query) => installed.filter(matches(query));
Module.findOne = async (query) => installed.find(matches(query)) || null;
Module.prototype.save = async function save() { installed.push({ _id: String(installed.length + 1), domain: this.domain, nameId: this.nameId, version: this.version }); };
Module.findOneAndDelete = async (query) => {
  const found = installed.find(matches(query));
  installed = installed.filter((item) => item !== found);
  return found;
};

test("biblioteca pública y cambios protegidos", async (t) => {
  const app = express();
  app.use(express.json());
  app.use("/modules", require("../src/routes/moduleRoutes"));
  const server = app.listen(0);
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}/modules`;
  const call = async (method, path = "", { domain = "a.pe", token, key, body } = {}) => {
    const headers = { "content-type": "application/json", ...(domain && { domain }), ...(token && { authorization: `Bearer ${token}` }), ...(key && { "x-admin-key": key }) };
    const response = await realFetch(base + path, { method, headers, body: body && JSON.stringify(body) });
    return { status: response.status, body: await response.json() };
  };
  const key = process.env.PLATFORM_ADMIN_KEY;
  const sam = { nameId: "sam", version: "1" };
  const woo = { nameId: "woo", version: "1" };

  assert.deepStrictEqual((await call("GET", "/library", { domain: null })).body.map((item) => item.access), ["free", "paid", "free"]);
  assert.strictEqual((await call("POST", "", { body: sam })).status, 401);
  assert.strictEqual((await call("POST", "", { body: sam, token: "otro" })).status, 403);
  assert.strictEqual((await call("POST", "", { body: sam, key: "x".repeat(40) })).status, 401);
  assert.strictEqual((await call("POST", "", { body: woo, token: "dueno" })).status, 403);
  assert.strictEqual((await call("POST", "", { body: sam, token: "dueno" })).status, 201);
  assert.strictEqual((await call("POST", "", { body: woo, key })).status, 201);
  assert.deepStrictEqual((await call("GET", "/library")).body.map((item) => item.installed), [true, true, false]);
  assert.strictEqual((await call("DELETE", "/2", { token: "dueno" })).status, 403);
  assert.strictEqual((await call("DELETE", "/1", { token: "dueno" })).status, 200);
  assert.strictEqual((await call("DELETE", "/2", { key })).status, 200);
  assert.strictEqual((await call("GET")).body.length, 0);
});
