export const MAX_SKILL_NAME_LENGTH = 64;

export interface ValidateSkillNameResult {
  valid: boolean;
  error: string;
}

/**
 * Validate skill name per Agent Skills spec (matches Python `_validate_name`).
 */
export function validateSkillName(name: string): ValidateSkillNameResult {
  if (!name || !name.trim()) {
    return { valid: false, error: "cannot be empty" };
  }

  if (name.length > MAX_SKILL_NAME_LENGTH) {
    return { valid: false, error: "cannot exceed 64 characters" };
  }

  if (name.includes("..") || name.includes("/") || name.includes("\\")) {
    return { valid: false, error: "cannot contain path components" };
  }

  if (name.startsWith("-") || name.endsWith("-") || name.includes("--")) {
    return {
      valid: false,
      error: "must be lowercase alphanumeric with single hyphens only",
    };
  }

  for (const c of name) {
    if (c === "-") continue;
    if (/\d/.test(c)) continue;
    if (c === c.toLowerCase() && /\p{L}/u.test(c)) continue;
    return {
      valid: false,
      error: "must be lowercase alphanumeric with single hyphens only",
    };
  }

  return { valid: true, error: "" };
}
