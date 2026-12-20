"use client";

export function RetryButton() {
  return (
    <button type="button" onClick={() => location.reload()} className="cfx-btn cfx-btn-primary">
      Try again
    </button>
  );
}
