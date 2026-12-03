// Missing in jsdom, and used by the toasts when they are clicked.
if (typeof Element !== 'undefined') {
  Object.defineProperty(Element.prototype, 'setPointerCapture', { value: () => undefined });
}
