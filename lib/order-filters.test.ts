import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanAwb, dtdcTrackUrl } from "./shipping/dtdc.ts";
import { asFilter, orderWhere } from "./order-filters.ts";

test("DTDC numbers typed from a booking slip are cleaned and checked", () => {
  assert.equal(cleanAwb(" d1234 5678-9 "), "D123456789");
  assert.equal(cleanAwb("7X1234567890"), "7X1234567890");
  assert.equal(cleanAwb("12345"), null);
  assert.equal(cleanAwb("ABC#12345"), null);
  assert.equal(cleanAwb(null), null);
  assert.match(dtdcTrackUrl("D123456789"), /strCnno=D123456789$/);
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
  assert.match(s.sql, /awb LIKE/);
});
