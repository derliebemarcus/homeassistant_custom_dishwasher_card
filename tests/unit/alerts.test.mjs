import assert from "node:assert/strict";
import test from "node:test";

import { createHass, entityState, installCardDom } from "./test-helpers.mjs";

const registry = installCardDom();
await import("../../src/homeassistant_custom_dishwasher_card.js");
const DishwasherCard = registry.get("dishwasher-card");

const SALT = "sensor.siemens_dishwasher_salt";
const RINSE_AID = "sensor.siemens_dishwasher_rinse_aid";
const LEGACY_SALT = "sensor.siemens_dishwasher_salt_nearly_empty";
const LEGACY_RINSE_AID = "sensor.siemens_dishwasher_rinse_aid_nearly_empty";

function createCard({ states = {}, language = "en", entities } = {}) {
  const card = new DishwasherCard();
  card.setConfig({
    title: "Dishwasher",
    entities: entities || {
      operation: "sensor.siemens_dishwasher_operation_state",
      salt: SALT,
      rinseAid: RINSE_AID,
    },
  });
  card.hass = createHass(states, language);
  return card;
}

function alerts(card) {
  return card._alerts().map(({ key, severity, label }) => [key, severity, label]);
}

function registryEntry(entityId) {
  return { di: "device-1", pl: "home_connect", ei: entityId };
}

async function discover(entityIds, config = {}) {
  const card = new DishwasherCard();
  card.setConfig({ device_id: "device-1", ...config });
  card._hass = createHass();
  card._hass.callWS = async () => entityIds.map(registryEntry);
  await card._discover();
  return card;
}

test("maps every supply state to the expected warning severity", () => {
  const expected = {
    empty: "critical",
    nearly_empty: "warning",
    present: "warning",
    confirmed: "warning",
    full: null,
    off: null,
    unknown: null,
    unavailable: null,
    constructor: null,
  };
  for (const [state, severity] of Object.entries(expected)) {
    const card = createCard({ states: { [SALT]: entityState(state) } });
    assert.deepEqual(
      card._alerts().map((alert) => alert.severity),
      severity ? [severity] : [],
      `salt state ${state}`,
    );
  }
});

test("labels warnings by supply and severity in every language", () => {
  const states = { [SALT]: entityState("nearly_empty"), [RINSE_AID]: entityState("empty") };
  assert.deepEqual(alerts(createCard({ states, language: "en" })), [
    ["salt", "warning", "Refill salt soon"],
    ["rinseAid", "critical", "Refill rinse aid"],
  ]);
  assert.deepEqual(alerts(createCard({ states, language: "de-DE" })), [
    ["salt", "warning", "Salz bald nachfüllen"],
    ["rinseAid", "critical", "Klarspüler nachfüllen"],
  ]);
  assert.deepEqual(alerts(createCard({ states, language: "da" })), [
    ["salt", "warning", "Påfyld snart salt"],
    ["rinseAid", "critical", "Påfyld afspændingsmiddel"],
  ]);

  const reversed = { [SALT]: entityState("empty"), [RINSE_AID]: entityState("nearly_empty") };
  assert.deepEqual(alerts(createCard({ states: reversed, language: "de" })), [
    ["salt", "critical", "Salz nachfüllen"],
    ["rinseAid", "warning", "Klarspüler bald nachfüllen"],
  ]);
  assert.deepEqual(alerts(createCard({ states: reversed, language: "da-DK" })), [
    ["salt", "critical", "Påfyld salt"],
    ["rinseAid", "warning", "Påfyld snart afspændingsmiddel"],
  ]);
});

test("renders both warnings below the title with more-info targets", () => {
  const card = createCard({
    states: { [SALT]: entityState("empty"), [RINSE_AID]: entityState("nearly_empty") },
  });
  const html = card.shadowRoot.innerHTML;

  assert.match(
    html,
    /<\/header>\s*<div class="alerts" role="status"><button class="alert" data-severity="critical" data-info="salt"><ha-icon icon="mdi:shaker-outline"><\/ha-icon><span>Refill salt<\/span><\/button><button class="alert" data-severity="warning" data-info="rinseAid"><ha-icon icon="mdi:water-alert-outline"><\/ha-icon><span>Refill rinse aid soon<\/span><\/button><\/div>\s*<div class="hero">/,
  );
  assert.match(html, /\.alert\[data-severity="critical"\]\{--tone:var\(--error-color/);

  card._moreInfo("salt");
  assert.deepEqual(card.lastDispatchedEvent.detail, { entityId: SALT });
  card._moreInfo("rinseAid");
  assert.deepEqual(card.lastDispatchedEvent.detail, { entityId: RINSE_AID });
});

test("ignores missing and unavailable supply entities", () => {
  const unmapped = createCard({ entities: { operation: "sensor.dishwasher_operation_state" } });
  assert.deepEqual(unmapped._alerts(), []);
  assert.doesNotMatch(unmapped.shadowRoot.innerHTML, /class="alerts"/);

  const missingState = createCard({ states: { [RINSE_AID]: entityState("unavailable") } });
  assert.deepEqual(missingState._alerts(), []);
  assert.doesNotMatch(missingState.shadowRoot.innerHTML, /class="alerts"/);
});

test("supports legacy Home Connect event sensors", () => {
  const card = createCard({
    entities: { salt: LEGACY_SALT, rinseAid: LEGACY_RINSE_AID },
    states: { [LEGACY_SALT]: entityState("present"), [LEGACY_RINSE_AID]: entityState("confirmed") },
  });
  assert.deepEqual(alerts(card), [
    ["salt", "warning", "Refill salt soon"],
    ["rinseAid", "warning", "Refill rinse aid soon"],
  ]);

  card.hass = createHass({ [LEGACY_SALT]: entityState("off"), [LEGACY_RINSE_AID]: entityState("off") }, "en");
  assert.deepEqual(card._alerts(), []);
});

test("keeps warnings visible while the dishwasher is powered off", () => {
  const card = createCard({
    entities: {
      operation: "sensor.siemens_dishwasher_operation_state",
      power: "switch.siemens_dishwasher_power",
      salt: SALT,
      rinseAid: RINSE_AID,
    },
    states: {
      "sensor.siemens_dishwasher_operation_state": entityState("inactive"),
      "switch.siemens_dishwasher_power": entityState("off"),
      [SALT]: entityState("empty"),
      [RINSE_AID]: entityState("nearly_empty"),
    },
  });
  const html = card.shadowRoot.innerHTML;
  assert.match(html, /Power on/);
  assert.match(html, /data-info="salt"/);
  assert.match(html, /data-info="rinseAid"/);
});

test("updates warnings on state changes without reloading the card", () => {
  const card = createCard({ states: { [SALT]: entityState("full"), [RINSE_AID]: entityState("full") } });
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="alerts"/);

  card.hass = createHass({ [SALT]: entityState("nearly_empty"), [RINSE_AID]: entityState("full") }, "en");
  assert.match(card.shadowRoot.innerHTML, /data-severity="warning" data-info="salt"/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /data-info="rinseAid"/);

  card.hass = createHass({ [SALT]: entityState("empty"), [RINSE_AID]: entityState("nearly_empty") }, "en");
  assert.match(card.shadowRoot.innerHTML, /data-severity="critical" data-info="salt"/);
  assert.match(card.shadowRoot.innerHTML, /data-severity="warning" data-info="rinseAid"/);

  card.hass = createHass({ [SALT]: entityState("full"), [RINSE_AID]: entityState("full") }, "en");
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="alerts"/);
});

test("discovers modern supply sensors and prefers them over legacy ones", async () => {
  const modern = await discover([LEGACY_SALT, SALT, LEGACY_RINSE_AID, RINSE_AID]);
  assert.equal(modern._entities.salt, SALT);
  assert.equal(modern._entities.rinseAid, RINSE_AID);

  const legacy = await discover([LEGACY_SALT, LEGACY_RINSE_AID]);
  assert.equal(legacy._entities.salt, LEGACY_SALT);
  assert.equal(legacy._entities.rinseAid, LEGACY_RINSE_AID);

  const none = await discover(["sensor.siemens_dishwasher_operation_state"]);
  assert.equal(none._entities.salt, undefined);
  assert.equal(none._entities.rinseAid, undefined);
});

test("explicit entity mappings take precedence over discovery", async () => {
  const card = await discover([SALT, RINSE_AID, "sensor.siemens_dishwasher_operation_state"], {
    entities: { salt: "sensor.custom_salt", rinseAid: "" },
  });
  assert.equal(card._entities.salt, "sensor.custom_salt");
  assert.equal(card._entities.rinseAid, RINSE_AID);
  assert.equal(card._entities.operation, "sensor.siemens_dishwasher_operation_state");

  const explicitOnly = new DishwasherCard();
  explicitOnly.setConfig({ entities: { salt: SALT, rinseAid: RINSE_AID } });
  assert.deepEqual(explicitOnly._entities, { salt: SALT, rinseAid: RINSE_AID });

  const failing = new DishwasherCard();
  failing.setConfig({ device_id: "device-1", entities: { salt: SALT } });
  failing._hass = createHass();
  failing._hass.callWS = async () => {
    throw new Error("registry unavailable");
  };
  const originalError = console.error;
  console.error = () => {};
  try {
    await failing._discover();
  } finally {
    console.error = originalError;
  }
  assert.deepEqual(failing._entities, { salt: SALT });
});
