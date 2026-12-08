import assert from "node:assert/strict";
import test from "node:test";
import { AUTO_ARCHIVE_HOURS, DEFAULT_AUTO_ARCHIVE_SETTINGS, autoArchiveSettingsSchema, autoArchiveSettingsUpdateSchema } from "./auto-archive-settings";

test("auto-archive accepts disabled settings and validates a whole-hour delay", () => {
  assert.deepEqual(autoArchiveSettingsSchema.parse({ enabled: true, hours: 12 }), { enabled: true, hours: 12 });
  assert.equal(autoArchiveSettingsSchema.safeParse({ enabled: false, hours: 24 }).success, true);
  for (const hours of [0, -1, 1.5, 8761, "12", null]) {
    assert.equal(autoArchiveSettingsSchema.safeParse({ enabled: true, hours }).success, false);
  }
  assert.equal(autoArchiveSettingsSchema.safeParse({ enabled: "true", hours: 12 }).success, false);
});

test("settings updates only allow the three delay choices and valid defaults", () => {
  assert.deepEqual(DEFAULT_AUTO_ARCHIVE_SETTINGS, { enabled: true, hours: 12 });
  for (const hours of AUTO_ARCHIVE_HOURS) {
    for (const enabled of [true, false]) {
      assert.equal(autoArchiveSettingsUpdateSchema.safeParse({ enabled, hours }).success, true);
    }
  }
  for (const hours of [1, 7, 18, 48, 8760]) {
    assert.equal(autoArchiveSettingsUpdateSchema.safeParse({ enabled: true, hours }).success, false);
  }
  // Existing custom values remain readable until the user chooses a supported delay.
  assert.equal(autoArchiveSettingsSchema.safeParse({ enabled: true, hours: 7 }).success, true);
});
