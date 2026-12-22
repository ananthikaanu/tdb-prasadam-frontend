export function focusAfterRetry(moveFocus: () => void): void {
  const focused = document.activeElement
  if (!focused || focused === document.body || focused.closest('[role="alert"]')) moveFocus()
}
