export type CreateSiteInput = {
  name: string;
  domain: string;
};

export type SiteFieldErrors = Partial<Record<keyof CreateSiteInput, string>>;

export function normalizeDomain(domain: string): string {
  return domain.trim().toLowerCase();
}

export function isValidDomain(domain: string): boolean {
  if (domain.length > 253) {
    return false;
  }

  const labels = domain.split(".");

  if (labels.length < 2) {
    return false;
  }

  return (
    labels.every(
      (label) =>
        label.length >= 1 &&
        label.length <= 63 &&
        /^[a-zA-Z0-9-]+$/.test(label) &&
        !label.startsWith("-") &&
        !label.endsWith("-"),
    ) && /[a-zA-Z]/.test(labels[labels.length - 1])
  );
}

export function validateSiteName(name: string): string | undefined {
  const normalized = name.trim();

  if (normalized.length === 0 || normalized.length > 100) {
    return "Website name must contain 1-100 characters.";
  }

  return undefined;
}

export function validateCreateSite(input: CreateSiteInput) {
  const values = {
    name: input.name.trim(),
    domain: normalizeDomain(input.domain),
  };

  const errors: SiteFieldErrors = {};

  const nameError = validateSiteName(values.name);

  if (nameError) {
    errors.name = nameError;
  }

  if (!isValidDomain(values.domain)) {
    errors.domain = "Enter a valid domain, such as example.com.";
  }

  return {
    values,
    errors,
    valid: Object.keys(errors).length === 0,
  };
}
