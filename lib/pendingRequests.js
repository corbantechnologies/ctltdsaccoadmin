// How many API requests are in flight, so buttons can show a spinner while
// the request they started is running (components/ui/button.jsx).
let count = 0;
const listeners = new Set();

function emit() {
  for (const l of listeners) l(count);
}

export function requestStarted() {
  count += 1;
  emit();
}

export function requestEnded() {
  count = Math.max(0, count - 1);
  emit();
}

export function pendingRequests() {
  return count;
}

export function subscribePending(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Successful saves (POST, PUT, PATCH, DELETE). The query provider refreshes
// what is on screen after each one, so banners and lists never go stale.
const writeListeners = new Set();

export function writeSucceeded() {
  for (const l of writeListeners) l();
}

export function subscribeWrites(listener) {
  writeListeners.add(listener);
  return () => writeListeners.delete(listener);
}
