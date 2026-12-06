import test from "node:test";
import assert from "node:assert/strict";

let caseNumber = 0;
const settle = async () => {
  for (let i = 0; i < 6; i++)
    await new Promise((resolve) => setImmediate(resolve));
};
function deferred() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
async function environment({ media, encode, play, request } = {}) {
  const nodes = new Map();
  const calls = [];
  let stopped = 0;
  class Element {
    listeners = new Map();
    hidden = false;
    checked = false;
    disabled = false;
    open = false;
    videoWidth = 640;
    videoHeight = 480;
    classList = { toggle() {} };
    dataset = {};
    addEventListener(name, callback) {
      this.listeners.set(name, callback);
    }
    async fire(name) {
      return this.listeners.get(name)?.();
    }
    showModal() {
      this.open = true;
    }
    play() {
      return play ? play() : Promise.resolve();
    }
  }
  const el = (id) => {
    if (!nodes.has(id)) nodes.set(id, new Element());
    return nodes.get(id);
  };
  const track = {
    stop() {
      stopped++;
    },
    addEventListener() {},
  };
  const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
  globalThis.document = {
    hidden: false,
    getElementById: el,
    addEventListener() {},
    createElement: () => ({
      getContext: () => ({ drawImage() {} }),
      toBlob: (callback) =>
        encode
          ? encode(callback)
          : callback(new Blob(["test"], { type: "image/jpeg" })),
    }),
  };
  globalThis.window = { addEventListener() {} };
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {
      mediaDevices: {
        getUserMedia: () => (media ? media(stream) : Promise.resolve(stream)),
      },
    },
  });
  globalThis.fetch = async (path, options) => {
    calls.push({ path, options });
    if (request) return request(path, options);
    return Response.json(
      path === "/detect-emotion"
        ? { emotion: "CALM", confidence: 80 }
        : { data: [] },
    );
  };
  const camera = await import(`../dist/camera.js?test=${++caseNumber}`);
  camera.setupCamera();
  const live = (callback) => {
    camera.openSession(false, callback);
    el("consent-checkbox").checked = true;
    return el("consent-checkbox").fire("change");
  };
  return {
    camera,
    el,
    calls,
    live,
    get stopped() {
      return stopped;
    },
  };
}

test("sample sessions neither request a camera nor send network requests", async () => {
  let permissionRequests = 0;
  const observations = [];
  const env = await environment({
    media: () => {
      permissionRequests++;
      throw new Error("unexpected camera");
    },
  });
  env.camera.openSession(true, (record) => observations.push(record));
  await env.el("camera-start").fire("click");
  await settle();
  env.camera.stopCamera();
  assert.equal(permissionRequests, 0);
  assert.equal(env.calls.length, 0);
  assert.equal(observations.length, 1);
});

test("closing while camera permission is pending releases the eventual stream", async () => {
  const permission = deferred();
  let stream;
  const env = await environment({
    media: (value) => {
      stream = value;
      return permission.promise;
    },
  });
  await env.live(() => {});
  const starting = env.el("camera-start").fire("click");
  env.camera.stopCamera();
  permission.resolve(stream);
  await starting;
  await settle();
  assert.equal(env.stopped, 1);
  assert.equal(env.calls.length, 0);
});

test("stopping during JPEG encoding prevents a new image upload", async () => {
  let finishEncoding;
  const env = await environment({
    encode: (callback) => {
      finishEncoding = callback;
    },
  });
  await env.live(() => {});
  await env.el("camera-start").fire("click");
  await settle();
  assert.equal(typeof finishEncoding, "function");
  env.camera.stopCamera();
  finishEncoding(new Blob(["test"]));
  await settle();
  assert.equal(env.calls.length, 0);
  assert.equal(env.stopped, 1);
});

test("stopping aborts an in-flight detection and never saves its result", async () => {
  let aborted = false;
  const env = await environment({
    request: (path, options) =>
      new Promise((resolve, reject) => {
        options.signal.addEventListener("abort", () => {
          aborted = true;
          reject(new Error("aborted"));
        });
      }),
  });
  await env.live(() => {});
  await env.el("camera-start").fire("click");
  await settle();
  env.camera.stopCamera();
  await settle();
  assert.equal(aborted, true);
  assert.deepEqual(
    env.calls.map((c) => c.path),
    ["/detect-emotion"],
  );
});

test("failed live saves stay isolated from sample mode and retry without duplicating accepted data", async () => {
  let sentRecord;
  const liveRecords = [],
    sampleRecords = [];
  const env = await environment({
    request: async (path, options) => {
      if (path === "/detect-emotion")
        return Response.json({ emotion: "CALM", confidence: 91 });
      if (path === "/emotions/batch") {
        sentRecord = JSON.parse(options.body).emotions[0];
        throw new Error("response lost");
      }
      return Response.json({ data: sentRecord ? [sentRecord] : [] });
    },
  });
  await env.live((record) => liveRecords.push(record));
  await env.el("camera-start").fire("click");
  await settle();
  assert.equal(env.el("retry-save").hidden, false);
  assert.equal(env.el("camera-start").disabled, true);
  env.camera.openSession(true, (record) => sampleRecords.push(record));
  const before = env.calls.length;
  assert.equal(env.el("retry-save").hidden, true);
  assert.equal(env.el("camera-start").disabled, false);
  await env.el("retry-save").fire("click");
  assert.equal(env.calls.length, before);
  await env.el("camera-start").fire("click");
  env.camera.stopCamera();
  await env.live((record) => liveRecords.push(record));
  assert.equal(env.el("camera-start").disabled, true);
  await env.el("retry-save").fire("click");
  assert.equal(env.calls.filter((c) => c.path === "/emotions/batch").length, 1);
  assert.equal(liveRecords.length, 1);
  assert.equal(sampleRecords.length, 1);
  assert.equal(env.el("retry-save").hidden, true);
});

test("stopping while video playback initializes does not reopen capture", async () => {
  const playback = deferred();
  const env = await environment({ play: () => playback.promise });
  await env.live(() => {});
  const starting = env.el("camera-start").fire("click");
  await settle();
  env.camera.stopCamera();
  playback.resolve();
  await starting;
  await settle();
  assert.equal(env.stopped, 1);
  assert.equal(env.calls.length, 0);
});

for (const succeeds of [true, false]) {
  test(`a save settling after Stop leaves usable recovery controls (success=${succeeds})`, async () => {
    const saving = deferred();
    const env = await environment({
      request: async (path) => {
        if (path === "/detect-emotion")
          return Response.json({ emotion: "CALM", confidence: 90 });
        return saving.promise;
      },
    });
    await env.live(() => {});
    await env.el("camera-start").fire("click");
    await settle();
    env.camera.stopCamera();
    assert.equal(env.el("camera-start").disabled, true);
    saving.resolve(
      succeeds
        ? Response.json({ message: "saved" })
        : new Response("failed", { status: 500 }),
    );
    await settle();
    assert.equal(env.el("camera-start").disabled, !succeeds);
    assert.equal(env.el("retry-save").hidden, succeeds);
  });
}

test("inline capture publishes live readings and confirmed saved counts", async () => {
  const env = await environment();
  await env.live(() => {});
  await env.el("camera-start").fire("click");
  await settle();
  assert.equal(env.el("live-expression").textContent, "CALM");
  assert.equal(env.el("live-confidence").textContent, "80.0%");
  assert.equal(env.el("live-confidence-meter").value, 80);
  assert.equal(env.el("live-observations").textContent, "1");
  assert.equal(env.el("live-saved").textContent, "1");
  assert.equal(env.el("live-bar-CALM").value, 100);
  assert.equal(env.el("session-dialog").dataset.running, "true");
  env.camera.stopCamera();
  assert.equal(env.el("session-dialog").dataset.running, "false");
  assert.equal(env.el("camera-video").hidden, true);
  assert.equal(env.el("live-expression").textContent, "CALM");
});

test("sample animation never invents model confidence and mode switch resets the signal", async () => {
  const env = await environment();
  env.camera.openSession(true, () => {});
  await env.el("camera-start").fire("click");
  await settle();
  assert.equal(env.el("capture-mode-badge").textContent, "SAMPLE RUNNING");
  assert.equal(env.el("live-confidence").textContent, "—");
  assert.equal(env.el("live-observations").textContent, "1");
  env.camera.openSession(false, () => {});
  assert.equal(env.el("live-expression").textContent, "WAITING");
  assert.equal(env.el("live-saved").textContent, "0");
  assert.equal(env.el("capture-mode-badge").textContent, "CAMERA OFF");
  assert.equal(env.el("camera-start").disabled, true);
});

test("no-face response clears the readout without recording an expression", async () => {
  const env = await environment({
    request: async () => Response.json({ emotion: "NO FACE", confidence: 0 }),
  });
  await env.live(() => {});
  await env.el("camera-start").fire("click");
  await settle();
  env.camera.stopCamera();
  assert.equal(env.el("live-expression").textContent, "NO FACE");
  assert.equal(env.el("live-confidence").textContent, "—");
  assert.equal(env.el("live-observations").textContent, "0");
  assert.equal(
    env.calls.filter((call) => call.path === "/emotions/batch").length,
    0,
  );
});

test("camera cannot start without consent or while workspace data is unavailable", async () => {
  let permissionRequests = 0;
  const env = await environment({
    media: () => {
      permissionRequests++;
      throw new Error("unexpected camera");
    },
  });
  env.camera.openSession(false, () => {});
  await env.el("camera-start").fire("click");
  assert.equal(permissionRequests, 0);
  await env.live(() => {});
  env.camera.setCaptureAvailable(false);
  assert.equal(env.el("camera-start").disabled, true);
  await env.el("camera-start").fire("click");
  env.camera.stopCamera();
  assert.equal(permissionRequests, 0);
  assert.equal(env.el("camera-start").disabled, true);
});

test("save completion after Stop updates the same session without restarting motion", async () => {
  const saving = deferred();
  const env = await environment({
    request: async (path) =>
      path === "/detect-emotion"
        ? Response.json({ emotion: "HAPPY", confidence: 92 })
        : saving.promise,
  });
  await env.live(() => {});
  await env.el("camera-start").fire("click");
  await settle();
  assert.equal(env.el("live-saved").textContent, "0");
  env.camera.stopCamera();
  saving.resolve(Response.json({ message: "saved" }));
  await settle();
  assert.equal(env.el("live-saved").textContent, "1");
  assert.equal(env.el("session-dialog").dataset.running, "false");
});
