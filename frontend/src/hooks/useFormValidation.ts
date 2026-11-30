'use client';

import { validateValues } from '@/utils/validationRules';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/**
 * Reusable form validation controller.
 *
 * Design notes
 * - Errors are derived from `values` on every render, so a field's error
 *   disappears the moment the value becomes valid — no stale error state.
 * - An error is only *shown* once its field has been "revealed" (blurred, or
 *   any field revealed by a submit attempt). This keeps the form quiet while
 *   the user is still filling it in for the first time.
 * - Shake is a per-field counter. It is bumped only when an error is newly
 *   detected, or when a submit attempt fails — never on every keystroke.
 * - Server errors are merged on top of client errors and are dropped for a
 *   field as soon as that field's value changes, because they are then stale.
 *
 * @param {object}   options
 * @param {object}   options.values     Flat map of fieldName -> current value.
 * @param {object}   options.rules      Flat map of fieldName -> rule | rule[].
 * @param {boolean}  options.scrollOnFocus  Scroll the first invalid field into view.
 */
export function useFormValidation({ values, rules, scrollOnFocus = true }) {
  const [revealed, setRevealed] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [formError, setFormErrorState] = useState('');
  const [formErrorToken, setFormErrorToken] = useState(0);
  const [submitCount, setSubmitCount] = useState(0);

  /** Bumps the shake token whenever a non-empty checkout-level error is set. */
  const setFormError = useCallback((message) => {
    setFormErrorState(message);
    if (message) setFormErrorToken((token) => token + 1);
  }, []);

  const nodesRef = useRef(new Map());

  const clientErrors = useMemo(() => validateValues(values, rules), [values, rules]);

  /** Every error, whether or not it is currently shown. Server errors win. */
  const allErrors = useMemo(
    () => ({ ...clientErrors, ...serverErrors }),
    [clientErrors, serverErrors]
  );

  /** Only the errors the user should currently see. */
  const errors = useMemo(() => {
    const shown = {};
    for (const [name, message] of Object.entries(allErrors)) {
      if (revealed[name]) shown[name] = message;
    }
    return shown;
  }, [allErrors, revealed]);

  const isValid = Object.keys(clientErrors).length === 0;

  /* -------- Shake: newly detected errors, or a failed submit -------- */
  /**
   * Shake tokens are derived during render (React's supported "adjust state
   * while rendering" pattern) rather than in an effect, so a field shakes in
   * the same paint that shows its error. A token only has to *change* to
   * retrigger the animation; its value is meaningless.
   *
   * Keyed on which fields are in error, not on the message text, so rewording
   * an existing error does not shake the field again.
   */
  const errorSignature = useMemo(() => Object.keys(errors).sort().join('|'), [errors]);

  const [shakeState, setShakeState] = useState({ tokens: {}, signature: '', submit: 0 });

  if (shakeState.signature !== errorSignature || shakeState.submit !== submitCount) {
    const isNewSubmit = submitCount > shakeState.submit;
    const previous = new Set(shakeState.signature ? shakeState.signature.split('|') : []);
    const tokens = { ...shakeState.tokens };

    Object.keys(errors).forEach((name) => {
      if (!previous.has(name) || isNewSubmit) tokens[name] = (tokens[name] || 0) + 1;
    });

    setShakeState({ tokens, signature: errorSignature, submit: submitCount });
  }

  const shakeTokens = shakeState.tokens;

  /* -------- Field registration (used for focus management) -------- */
  const setFieldNode = useCallback((name, node) => {
    if (node) nodesRef.current.set(name, node);
    else nodesRef.current.delete(name);
  }, []);

  /** Picks the invalid field that comes first in DOM order, not object order. */
  const focusFirstInvalid = useCallback((invalidNames) => {
    const candidates = invalidNames
      .map((name) => nodesRef.current.get(name))
      .filter((node) => node && node.isConnected);

    if (!candidates.length) return false;

    const first = candidates.reduce((best, node) => {
      if (!best) return node;
      const position = best.compareDocumentPosition(node);
      return position & Node.DOCUMENT_POSITION_PRECEDING ? node : best;
    }, null);

    if (!first) return false;

    first.focus({ preventScroll: scrollOnFocus });

    if (scrollOnFocus) {
      const prefersReducedMotion =
        typeof window !== 'undefined'
        && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      first.scrollIntoView({
        block: 'center',
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }

    return true;
  }, [scrollOnFocus]);

  /**
   * Focus is requested as state and applied in an effect rather than from a
   * rAF callback: effects always run after React commits, including when the
   * tab is hidden (rAF does not) and when the fields only mount as part of the
   * same update — such as being sent back to an earlier checkout step.
   */
  const [focusRequest, setFocusRequest] = useState(null);

  // A fresh object each call, so repeat submits re-run the effect.
  const requestFocus = useCallback((names) => setFocusRequest({ names }), []);

  useEffect(() => {
    if (!focusRequest) return;
    focusFirstInvalid(focusRequest.names);
  }, [focusRequest, focusFirstInvalid]);

  const revealField = useCallback((name) => {
    setRevealed((prev) => (prev[name] ? prev : { ...prev, [name]: true }));
  }, []);

  const revealAll = useCallback(() => {
    const next = {};
    Object.keys(rules || {}).forEach((name) => {
      next[name] = true;
    });
    setRevealed(next);
    return next;
  }, [rules]);

  const clearServerError = useCallback((name) => {
    setServerErrors((prev) => {
      if (!(name in prev)) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }, []);

  /** Applies a `{ fieldName: message }` map plus an optional form-level message. */
  const applyServerErrors = useCallback(({ fieldErrors = {}, formMessage = '' } = {}) => {
    setServerErrors(fieldErrors);
    setFormError(formMessage);

    const names = Object.keys(fieldErrors);
    if (names.length) {
      setRevealed((prev) => {
        const next = { ...prev };
        names.forEach((name) => {
          next[name] = true;
        });
        return next;
      });
      setSubmitCount((count) => count + 1);
      requestFocus(names);
    }
  }, [requestFocus, setFormError]);

  const resetErrors = useCallback(() => {
    setServerErrors({});
    setFormErrorState('');
  }, []);

  /**
   * Validates everything. On failure: reveals all fields, shakes the invalid
   * ones, focuses the first, and returns false — `onValid` is not called.
   */
  const handleSubmit = useCallback((onValid) => {
    setServerErrors({});
    const invalidNames = Object.keys(clientErrors);

    if (invalidNames.length) {
      revealAll();
      setSubmitCount((count) => count + 1);
      setFormErrorState('');
      requestFocus(invalidNames);
      return false;
    }

    setFormErrorState('');
    onValid?.();
    return true;
  }, [clientErrors, revealAll, requestFocus]);

  /**
   * Props for a field's control. Spread onto the input/select/textarea.
   * `onValueChange` clears any stale server error for that field.
   */
  const register = (name) => ({
    name,
    ref: (node) => setFieldNode(name, node),
    error: errors[name],
    shakeToken: shakeTokens[name] || 0,
    onBlur: () => revealField(name),
    onValueChange: () => clearServerError(name),
  });

  return {
    errors,
    allErrors,
    isValid,
    formError,
    setFormError,
    formErrorToken,
    invalidCount: Object.keys(errors).length,
    register,
    handleSubmit,
    applyServerErrors,
    resetErrors,
    revealField,
    focusFirstInvalid,
  };
}

export default useFormValidation;
