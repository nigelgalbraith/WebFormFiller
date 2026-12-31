// IMPORTS
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import "../js/core/constants.js";


// CONSTANTS
const { STORAGE } = globalThis.WebFormFillerConstants;
const minute = 60_000;
const start = Date.UTC(2026, 0, 1);


// BROWSER EVENTS
/** Simulates Firefox event registration and notification */
function browserEvent() {
  const listeners = [];
  return {
    addListener(listener) {
      listeners.push(listener);
    },
    async emit(...args) {
      await Promise.all(listeners.map(listener => listener(...args)));
    }
  };
}


// STORAGE SIMULATION
const changed = browserEvent();
const pending = [];


/** Creates an in-memory storage area with change notifications */
function storageArea(area) {
  const data = new Map();
  function update(key, value) {
    const oldValue = data.get(key);
    if (oldValue === value) return;
    if (value === undefined) data.delete(key);
    else data.set(key, value);
    const changes = {
      [key]: {
        oldValue,
        newValue: value
      }
    };
    pending.push(changed.emit(changes, area));
  }
  return {
    data,
    async get(key) {
      return { [key]: data.get(key) };
    },
    async set(values) {
      for (const [key, value] of Object.entries(values)) {
        update(key, value);
      }
    },
    async remove(keys) {
      for (const key of [keys].flat()) update(key, undefined);
    }
  };
}


// ALARM SIMULATION
const local = storageArea("local");
const session = storageArea("session");
const scheduled = new Map();

const alarms = {
  onAlarm: browserEvent(),
  async get(name) {
    return scheduled.get(name);
  },
  async create(name, options) {
    const scheduledTime = options.when ??
      Date.now() + options.delayInMinutes * minute;
    scheduled.set(name, {
      name,
      scheduledTime
    });
  },
  async clear(name) {
    return scheduled.delete(name);
  }
};


// BROWSER ENVIRONMENT
globalThis.browser = {
  storage: {
    local,
    session,
    onChanged: changed
  },
  alarms,
  runtime: {
    getURL: file => new URL("../" + file, import.meta.url).href,
    onMessage: browserEvent()
  },
  action: {
    onClicked: browserEvent()
  },
  tabs: {
    onRemoved: browserEvent()
  }
};

if (!navigator.locks) {
  Object.defineProperty(navigator, "locks", {
    value: { request: (_, run) => run() }
  });
}


// APPLICATION MODULES
const store = await import("../js/core/storageManager.js");

const {
  ALARM,
  ACTIVITY,
  PREFERENCE
} = store.AUTO_LOCK;

await import("../extension/background.js");


// HELPERS
/** Waits for background work triggered by storage changes */
async function flush() {
  while (pending.length) await Promise.all(pending.splice(0));
}


/** Simulates an unlocked session without using real credentials */
async function unlock(minutes = 5) {
  await store.setAutoLockMinutes(minutes);
  await flush();
  await session.set({
    [STORAGE.SESSION_KEY]: "test-session",
    [ACTIVITY]: Date.now()
  });
  await flush();
}


/** Removes a fired one-time alarm before notifying its listeners */
async function fire() {
  const alarm = scheduled.get(ALARM);
  assert.ok(alarm);
  scheduled.delete(ALARM);
  await alarms.onAlarm.emit(alarm);
  await flush();
}


// TEST SETUP
let now;


/** Clears simulated storage, alarms and elapsed time before each test */
beforeEach(async t => {
  await alarms.onAlarm.emit({ name: "unrelated" });
  await flush();
  local.data.clear();
  session.data.clear();
  scheduled.clear();
  now = start;
  t.mock.method(Date, "now", () => now);
});


// ALARM SCHEDULING
test("Browser restart mode leaves no inactivity alarm", async () => {
  await unlock(0);
  assert.equal(scheduled.has(ALARM), false);
  assert.equal(await store.isStorageUnlocked(), true);
});


test("Unlocking schedules the selected timeout", async () => {
  await unlock(15);
  assert.equal(scheduled.get(ALARM).scheduledTime, start + 15 * minute);
});


test("Activity reschedules the alarm from the latest interaction", async () => {
  await unlock();
  now += 4 * minute;
  await store.recordStorageActivity();
  await flush();
  assert.equal(scheduled.get(ALARM).scheduledTime, start + 9 * minute);
});


test("Changing the preference replaces or cancels the alarm", async () => {
  await unlock();
  await store.setAutoLockMinutes(30);
  await flush();
  assert.equal(scheduled.get(ALARM).scheduledTime, start + 30 * minute);
  await store.setAutoLockMinutes(0);
  await flush();
  assert.equal(scheduled.has(ALARM), false);
  assert.equal(await store.isStorageUnlocked(), true);
});


// ALARM EXPIRY
test("An expired alarm clears the session and preserves the preference", async () => {
  await unlock();
  now += 5 * minute;
  await fire();
  assert.equal(session.data.has(STORAGE.SESSION_KEY), false);
  assert.equal(session.data.has(ACTIVITY), false);
  assert.equal(scheduled.has(ALARM), false);
  assert.equal(local.data.get(PREFERENCE), 5);
});


test("A stale alarm cannot lock a recently active session", async () => {
  await unlock();
  const old = scheduled.get(ALARM);
  now += 4 * minute;
  await store.recordStorageActivity();
  await flush();
  now = old.scheduledTime;
  await alarms.onAlarm.emit(old);
  await flush();
  assert.equal(session.data.has(STORAGE.SESSION_KEY), true);
  assert.equal(scheduled.get(ALARM).scheduledTime, start + 9 * minute);
});


test("An early alarm is restored for the original deadline", async () => {
  await unlock();
  now += minute;
  await fire();
  assert.equal(scheduled.get(ALARM).scheduledTime, start + 5 * minute);
});


// CLEANUP AND EVENT FILTERING
test("Manual locking cancels the outstanding alarm", async () => {
  await unlock();
  assert.ok(scheduled.has(ALARM));
  await store.lockStorage();
  await flush();
  assert.equal(scheduled.has(ALARM), false);
});


test("Unrelated events do not read or reschedule the alarm", async t => {
  await unlock();
  const get = t.mock.method(alarms, "get");
  const original = scheduled.get(ALARM);
  await local.set({ theme: "dark" });
  await session.set({ other: true });
  await alarms.onAlarm.emit({ name: "other" });
  await flush();
  assert.equal(get.mock.callCount(), 0);
  assert.equal(scheduled.get(ALARM), original);
});


// ERROR RECOVERY
test("A failed alarm check retries after one minute", async t => {
  await unlock();
  const log = t.mock.method(console, "error", () => {});
  t.mock.method(alarms, "get", async () => {
    throw new Error("Simulated alarm failure");
  }, { times: 1 });
  await fire();
  assert.equal(log.mock.callCount(), 1);
  assert.equal(scheduled.get(ALARM).scheduledTime, start + minute);
  now += minute;
  await fire();
  assert.equal(scheduled.get(ALARM).scheduledTime, start + 5 * minute);
});