import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_RATES, codCharge, dtdcPrice, rateCard, slabs, zoneFor } from "./shipping/rates.ts";
import { bookingBody, dtdcConfig, parseServiceability, readBooking, readTracking } from "./shipping/dtdc.ts";

test("zones from pincodes", () => {
  assert.equal(zoneFor("520010", "520015"), "local");      // Vijayawada → Vijayawada
  assert.equal(zoneFor("520010", "530001"), "regional");   // Vijayawada → Visakhapatnam
  assert.equal(zoneFor("520010", "560034"), "metro");      // → Bengaluru
  assert.equal(zoneFor("520010", "302001"), "national");   // → Jaipur
  assert.equal(zoneFor("520010", "781001"), "special");    // → Guwahati
  assert.equal(zoneFor("520010", "190001"), "special");    // → Srinagar
});

test("500 g slabs and prices", () => {
  assert.equal(slabs(0.3), 1);
  assert.equal(slabs(0.5), 1);
  assert.equal(slabs(0.63), 2);
  assert.equal(slabs(1.2), 3);
  const p = dtdcPrice({ from: "520010", to: "302001", weightKg: 0.63, value: 400, cod: false }, DEFAULT_RATES);
  assert.equal(p.total, DEFAULT_RATES.national.first + DEFAULT_RATES.national.extra);
  const cod = dtdcPrice({ from: "520010", to: "302001", weightKg: 0.63, value: 400, cod: true }, DEFAULT_RATES);
  assert.equal(cod.total - p.total, codCharge(400, DEFAULT_RATES));
});

test("COD charge is the minimum or a percentage, whichever is higher", () => {
  const card = rateCard({ DTDC_COD: "40/2" });
  assert.equal(codCharge(500, card), 40);
  assert.equal(codCharge(5000, card), 100);
});

test("rate card from the environment, ignoring bad entries", () => {
  const card = rateCard({ DTDC_RATES: "local:30/15, national:90/45, mars:1/1, metro:abc" });
  assert.deepEqual(card.local, { first: 30, extra: 15 });
  assert.deepEqual(card.national, { first: 90, extra: 45 });
  assert.deepEqual(card.metro, DEFAULT_RATES.metro);
});

test("serviceability replies", () => {
  assert.deepEqual(parseServiceability({ ZIPCODE_RESP: [{ MESSAGE: "SUCCESS", SERV_COD: "Y" }], SERV_LIST: [{ b2C_SERVICEABLE: "YES", b2C_COD_Serviceable: "NO" }] }), { serviceable: true, cod: false });
  assert.deepEqual(parseServiceability({ ZIPCODE_RESP: [{ MESSAGE: "SUCCESS" }], SERV_LIST: [{ b2C_SERVICEABLE: "NO" }] }), { serviceable: false, cod: false });
  assert.deepEqual(parseServiceability({ ZIPCODE_RESP: [{ MESSAGE: "Invalid pincode" }] }), { serviceable: false, cod: false });
  assert.equal(parseServiceability({ something: "else" }), null);
});

test("booking body and reply", () => {
  const c = dtdcConfig({ DTDC_CUSTOMER_CODE: "GL1234", DTDC_SERVICE_TYPE: "B2C PRIORITY", DTDC_COMMODITY_ID: "7" });
  const party = { name: "A", phone: "9000000000", line1: "1 Main Road", pincode: "520010", city: "Vijayawada", state: "Andhra Pradesh" };
  const body = bookingBody({ reference: "AM123-4", from: party, to: { ...party, pincode: "560034", city: "Bengaluru", state: "Karnataka" }, weightKg: 0.634, declaredValue: 398.6, codAmount: 0, description: "x".repeat(400) }, c);
  const k = body.consignments[0];
  assert.equal(k.customer_code, "GL1234");
  assert.equal(k.weight, "0.63");
  assert.equal(k.declared_value, "399");
  assert.equal(k.cod_amount, "");
  assert.equal(k.description.length, 249);
  assert.equal(k.destination_details.pincode, "560034");
  assert.equal(readBooking({ status: "OK", data: [{ success: true, reference_number: "D12345678" }] }), "D12345678");
  assert.throws(() => readBooking({ status: "OK", data: [{ success: false, message: "Invalid pincode" }] }), /Invalid pincode/);
  assert.throws(() => readBooking({ status: "FAILED" }), /waybill/);
});

test("tracking replies", () => {
  const t = readTracking({ trackHeader: { strStatus: "Delivered" }, trackDetails: [{ strAction: "Booked", strActionDate: "01122026", strActionTime: "1015", strOrigin: "Vijayawada" }] });
  assert.equal(t?.delivered, true);
  assert.equal(t?.events[0].at, "01/12/2026 10:15");
  assert.equal(readTracking({ trackHeader: { strStatus: "Not Delivered" } })?.delivered, false);
  assert.equal(readTracking({ trackHeader: { strStatus: "Out For Delivery" } })?.delivered, false);
  assert.equal(readTracking({ trackHeader: { strStatus: "RTO Delivered" } })?.returned, true);
  assert.equal(readTracking({}), null);
});
