import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanConsignment, isDeliveredStatus } from "./shipping/tracking.ts";
import { dtdcWhen, parseDtdc } from "./shipping/dtdc.ts";
import { asFilter, orderWhere } from "./order-filters.ts";

test("consignment numbers are cleaned and checked", () => {
  assert.equal(cleanConsignment(" d1234 5678-9 "), "D123456789");
  assert.equal(cleanConsignment("7X1234567890"), "7X1234567890");
  assert.equal(cleanConsignment("12345"), null);
  assert.equal(cleanConsignment("ABC#12345"), null);
});

test("delivered status text", () => {
  assert.equal(isDeliveredStatus("DELIVERED"), true);
  assert.equal(isDeliveredStatus("Delivered"), true);
  assert.equal(isDeliveredStatus("NOT DELIVERED"), false);
  assert.equal(isDeliveredStatus("UNDELIVERED"), false);
  assert.equal(isDeliveredStatus("RTO DELIVERED"), false);
  assert.equal(isDeliveredStatus("OUT FOR DELIVERY"), false);
  assert.equal(isDeliveredStatus("IN TRANSIT"), false);
});

test("DTDC response is shaped for the dashboard", () => {
  assert.equal(dtdcWhen("09122026", "1530"), "9 Dec 2026, 15:30");
  const r = parseDtdc({
    statusFlag: true,
    trackHeader: { strShipmentNo: "D123456789", strStatus: "DELIVERED", strStatusTransOn: "11122026", strStatusTransTime: "1015" },
    trackDetails: [
      { strAction: "BOOKED", strOrigin: "HYDERABAD", strActionDate: "09122026", strActionTime: "1800" },
      { strAction: "DELIVERED", strDestination: "BENGALURU", strActionDate: "11122026", strActionTime: "1015" },
    ],
  });
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.delivered, true);
    assert.equal(r.at, "11 Dec 2026, 10:15");
    assert.equal(r.events[0].action, "DELIVERED");
    assert.equal(r.events[0].place, "BENGALURU");
  }
  const none = parseDtdc({ statusFlag: false, errorDetails: [{ name: "strError", value: "Invalid Consignment Number" }] });
  assert.deepEqual(none, { ok: false, error: "Invalid Consignment Number" });
});

test("order filters", () => {
  assert.equal(asFilter("shipped"), "shipped");
  assert.equal(asFilter("nope"), "all");
  assert.deepEqual(orderWhere("all"), { sql: "1=1", params: [] });
  assert.deepEqual(orderWhere("shipped"), { sql: "status = 'dispatched'", params: [] });
  assert.deepEqual(orderWhere("cancelled"), { sql: "status = ?", params: ["cancelled"] });
  assert.match(orderWhere("today").sql, /UTC_TIMESTAMP/);
  const s = orderWhere("delivered", "50%_off");
  assert.equal(s.params[0], "delivered");
  assert.equal(s.params[1], "%50\\%\\_off%");
  assert.equal(s.params.length, 5);
});
