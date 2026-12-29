import test from "node:test";
import assert from "node:assert/strict";
import { greetingName, isRateLimited, spamReason } from "../lib/spam-guard";

test("blocca la campagna dei finti premi e i link nel nome", () => {
  assert.ok(spamReason("lisa Adams", ["Your entry is now qualified for a cash prize"]));
  assert.ok(spamReason("Vinci su evil.com/x", []));
});

test("lascia passare un preventivo vero, anche con link da programmare", () => {
  assert.equal(
    spamReason("Mario Rossi", ["Rossi S.r.l.", "Sui tag va https://g.page/r/abc/review, 200 pz"]),
    null
  );
});

test("il saluto usa solo nomi plausibili", () => {
  assert.equal(greetingName(" Nicolò D'Angelo "), "Nicolò D'Angelo");
  for (const n of ["evil.com", "Win 1000$ now", "You have won a big prize", null]) {
    assert.equal(greetingName(n), "");
  }
});

test("limite per chiave", () => {
  const run = (key: string) => isRateLimited(key, 2, 60_000);
  assert.deepEqual([run("a"), run("a"), run("a"), run("b")], [false, false, true, false]);
});
