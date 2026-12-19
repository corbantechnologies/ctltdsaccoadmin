// The real reason an API call failed, for a toast. Reads, in order: the first
// refused row, `detail` (permission and sign-in refusals), `error`, `message`,
// then the first field error. Falls back to the given text plus the status.
export function apiErrorMessage(error, fallback = "Something went wrong.") {
  const res = error?.response;
  // Not an HTTP failure at all: a bug in the page stopped the request being
  // made. Show the real error rather than blaming the connection.
  if (!res && !error?.request && !error?.isAxiosError) {
    return `${fallback} The page hit an error before sending: ${error?.message || error}. Please tell support.`;
  }
  // No answer at all. Most often the file was edited and saved after it was
  // chosen: the browser then refuses to send it (Chrome: ERR_UPLOAD_FILE_CHANGED)
  // and nothing reaches the API.
  if (!res) return `${fallback} Nothing reached the server. If you edited the file after choosing it, remove it (×) and choose it again. Otherwise check the connection and try again.`;
  const { status, data } = res;
  if (data && typeof data === "object" && !(data instanceof Blob)) {
    const first = Array.isArray(data.errors) ? data.errors[0] : null;
    if (first) {
      const text = typeof first === "string" ? first : first.error || first.message || first.detail || JSON.stringify(first);
      return first?.row ? `Row ${first.row}: ${text}` : text;
    }
    for (const key of ["detail", "error", "message"]) {
      if (typeof data[key] === "string" && data[key]) return data[key];
    }
    if (Array.isArray(data.non_field_errors) && data.non_field_errors[0]) return data.non_field_errors[0];
    const entry = Object.entries(data)[0];
    if (entry) {
      const [field, value] = entry;
      const text = Array.isArray(value) ? value[0] : typeof value === "string" ? value : JSON.stringify(value);
      return `${field}: ${text}`;
    }
  }
  if (status === 413) return `${fallback} The file is too large.`;
  if (status >= 500) return `${fallback} The server hit an error (${status}). Please tell support.`;
  return `${fallback} (${status})`;
}
