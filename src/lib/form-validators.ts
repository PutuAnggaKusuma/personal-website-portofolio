const EMAIL_LOCAL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const DOMAIN_LABEL_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;
const ALPHA_TLD_REGEX = /^[a-zA-Z]{2,63}$/;
const PUNYCODE_TLD_REGEX = /^xn--[a-zA-Z0-9]{2,59}$/i;

export interface EmailErrorMessages {
  required: string;
  tooLong: string;
  invalid: string;
}

const DEFAULT_EN_EMAIL_MESSAGES: EmailErrorMessages = {
  required: "Email address is required.",
  tooLong: "Email address must not exceed 254 characters.",
  invalid: "Please enter a valid email address (e.g., name@domain.com).",
};

const DEFAULT_ID_EMAIL_MESSAGES: EmailErrorMessages = {
  required: "Email wajib diisi.",
  tooLong: "Email maksimal 254 karakter.",
  invalid: "Masukkan alamat email yang valid (contoh: nama@domain.com).",
};

/**
 * Validates email syntax using WHATWG HTML email rules paired with
 * RFC 5321 length limits (<= 254 total, <= 64 local-part) and valid domain/TLD checks.
 */
export function validateEmailAddress(
  raw: string,
  locale: "en" | "id" = "en"
): string | undefined {
  const msgs =
    locale === "id" ? DEFAULT_ID_EMAIL_MESSAGES : DEFAULT_EN_EMAIL_MESSAGES;
  const email = raw.trim();

  if (!email) {
    return msgs.required;
  }

  if (email.length > 254) {
    return msgs.tooLong;
  }

  if (/\s/.test(email)) {
    return msgs.invalid;
  }

  const parts = email.split("@");
  if (parts.length !== 2) {
    return msgs.invalid;
  }

  const [localPart, domainPart] = parts;
  if (!localPart || localPart.length > 64) {
    return msgs.invalid;
  }

  if (
    localPart.startsWith(".") ||
    localPart.endsWith(".") ||
    localPart.includes("..") ||
    !EMAIL_LOCAL_REGEX.test(localPart)
  ) {
    return msgs.invalid;
  }

  if (!domainPart || domainPart.length > 253 || !domainPart.includes(".")) {
    return msgs.invalid;
  }

  const labels = domainPart.split(".");
  if (labels.some((label) => !DOMAIN_LABEL_REGEX.test(label))) {
    return msgs.invalid;
  }

  const tld = labels[labels.length - 1];
  if (!ALPHA_TLD_REGEX.test(tld) && !PUNYCODE_TLD_REGEX.test(tld)) {
    return msgs.invalid;
  }

  return undefined;
}

export function isValidEmailAddress(raw: string): boolean {
  return validateEmailAddress(raw) === undefined;
}

export function hasDisallowedPhoneChars(raw: string): boolean {
  if (/[^0-9+\s()-]/.test(raw)) return true;
  const trimmedStart = raw.trimStart();
  const plusCount = (trimmedStart.match(/\+/g) ?? []).length;
  return plusCount > 1 || (plusCount === 1 && !trimmedStart.startsWith("+"));
}

/**
 * Strips disallowed characters from a live phone input while preserving
 * a single leading '+' (E.164), digits 0-9, spaces, hyphens, and parentheses up to 15 digits.
 */
export function sanitizePhoneInput(raw: string): string {
  const hasLeadingPlus = raw.trimStart().startsWith("+");
  let digitCount = 0;
  let openParenCount = 0;
  let closeParenCount = 0;
  let digitsSinceOpenParen = 0;
  let result = hasLeadingPlus ? "+" : "";
  let prevWasSeparator = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch >= "0" && ch <= "9") {
      if (digitCount >= 15) continue;
      result += ch;
      digitCount++;
      if (openParenCount === 1 && closeParenCount === 0) {
        digitsSinceOpenParen++;
      }
      prevWasSeparator = false;
    } else if (
      ch === "(" &&
      openParenCount === 0 &&
      closeParenCount === 0 &&
      result !== "+"
    ) {
      result += ch;
      openParenCount = 1;
      digitsSinceOpenParen = 0;
      prevWasSeparator = false;
    } else if (
      ch === ")" &&
      openParenCount === 1 &&
      closeParenCount === 0 &&
      digitsSinceOpenParen > 0
    ) {
      result += ch;
      closeParenCount = 1;
      prevWasSeparator = false;
    } else if (
      (ch === " " || ch === "-") &&
      result.length > 0 &&
      result !== "+"
    ) {
      if (!prevWasSeparator) {
        result += ch;
        prevWasSeparator = true;
      }
    }
  }

  return result.slice(0, 24);
}

/**
 * Validates phone numbers against ITU-T E.164 bounds (8-15 digits),
 * disallowing letters, unbalanced parentheses, invalid leading '+0', Indonesian '+620...' typos, and repeating digits.
 */
export function validatePhoneNumber(raw: string): string | undefined {
  const cleaned = raw.trim();
  if (!cleaned) {
    return "Phone number is required.";
  }

  if (/[^0-9+\s()-]/.test(cleaned)) {
    return "Phone number must contain only digits (0-9) and optional leading +.";
  }

  const plusCount = (cleaned.match(/\+/g) ?? []).length;
  if (plusCount > 1 || (plusCount === 1 && !cleaned.startsWith("+"))) {
    return "The '+' prefix can only appear at the beginning of the number.";
  }

  let parenDepth = 0;
  let parenPairs = 0;
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (ch === "(") {
      parenDepth++;
      parenPairs++;
      if (parenDepth > 1 || parenPairs > 1) {
        return "Please use at most one balanced area-code parenthesis group (e.g., (021) 555-1234).";
      }
    } else if (ch === ")") {
      parenDepth--;
      if (parenDepth < 0) {
        return "Unbalanced parentheses in phone number.";
      }
    }
  }
  if (parenDepth !== 0) {
    return "Unbalanced parentheses in phone number.";
  }
  if (/\(\s*\)/.test(cleaned)) {
    return "Parentheses cannot be empty.";
  }

  const digits = cleaned.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) {
    return "Phone number must be between 8 and 15 digits (e.g., +62 812-3456-7890).";
  }

  if (/^(\d)\1+$/.test(digits)) {
    return "Please enter a realistic phone number.";
  }

  if (cleaned.startsWith("+0")) {
    return "International format cannot start with +0 (use +62 for Indonesia).";
  }

  if (cleaned.startsWith("+62") || (!cleaned.startsWith("+") && digits.startsWith("62"))) {
    const subscriber = digits.slice(2);
    if (subscriber.startsWith("0") || subscriber.length < 7) {
      return "Invalid Indonesian number after 62 (e.g., +62 812-3456-7890).";
    }
  } else if (cleaned.startsWith("0") && cleaned.startsWith("00")) {
    return "Local numbers should start with a single 0 (e.g., 0812-3456-7890) or +.";
  }

  return undefined;
}

/**
 * Strips all non-digit characters from numeric inputs (e.g., estimated budget).
 */
export function sanitizeDigitsInput(raw: string, maxDigits = 15): string {
  return raw.replace(/\D/g, "").slice(0, maxDigits);
}

/**
 * Validates numeric-only estimated budget values (1-15 digits, positive integer > 0).
 */
export function validateNumericBudget(raw: string): string | undefined {
  const cleaned = raw.trim();
  if (!cleaned) {
    return "Estimated budget is required.";
  }

  if (!/^\d+$/.test(cleaned)) {
    return "Estimated budget must contain numbers only (0-9).";
  }

  if (cleaned.length > 15) {
    return "Estimated budget must not exceed 15 digits.";
  }

  if (Number(cleaned) <= 0) {
    return "Estimated budget must be greater than 0.";
  }

  return undefined;
}

/**
 * Checks whether a value is a well-formed HTTP/HTTPS URL with a valid host.
 */
export function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }

    const host = parsed.hostname;
    if (!host) return false;
    if (host === "localhost") return true;
    return host.includes(".") && !host.startsWith(".") && !host.endsWith(".");
  } catch {
    return false;
  }
}
