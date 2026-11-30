export type GuestTravelFields = {
  nationality: string;
  dob: string;
  passportId: string;
  passportExpiry: string;
};

export type GuestTravelValidationMessages = {
  nationalityRequired: string;
  dobRequired: string;
  dobInvalid: string;
  dobFuture: string;
  passportIdRequired: string;
  passportIdInvalid: string;
  passportExpiryRequired: string;
  passportExpiryInvalid: string;
  passportExpired: string;
};

const PASSPORT_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 \-]{4,31}$/;

/** Parse `YYYY-MM-DD` in local time (avoids UTC off-by-one). */
export function parseDateOnly(value: string): Date | null {
  const trimmed = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  if (
    date.getFullYear() !== year
    || date.getMonth() !== month
    || date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function validateGuestTravelFields(
  guest: GuestTravelFields,
  messages: GuestTravelValidationMessages,
  options: { activityDate?: Date } = {},
): Partial<Record<keyof GuestTravelFields, string>> {
  const errors: Partial<Record<keyof GuestTravelFields, string>> = {};
  const today = startOfDay(new Date());
  const activityDay = options.activityDate ? startOfDay(options.activityDate) : today;

  if (!guest.nationality.trim()) {
    errors.nationality = messages.nationalityRequired;
  }

  const dobRaw = guest.dob.trim();
  if (!dobRaw) {
    errors.dob = messages.dobRequired;
  } else {
    const dob = parseDateOnly(dobRaw);
    if (!dob) {
      errors.dob = messages.dobInvalid;
    } else if (dob.getTime() > today.getTime()) {
      errors.dob = messages.dobFuture;
    }
  }

  const passportId = guest.passportId.trim();
  if (!passportId) {
    errors.passportId = messages.passportIdRequired;
  } else if (!PASSPORT_ID_PATTERN.test(passportId)) {
    errors.passportId = messages.passportIdInvalid;
  }

  const expiryRaw = guest.passportExpiry.trim();
  if (!expiryRaw) {
    errors.passportExpiry = messages.passportExpiryRequired;
  } else {
    const expiry = parseDateOnly(expiryRaw);
    if (!expiry) {
      errors.passportExpiry = messages.passportExpiryInvalid;
    } else if (expiry.getTime() < activityDay.getTime()) {
      errors.passportExpiry = messages.passportExpired;
    }
  }

  return errors;
}

export function guestTravelFieldsValid(
  guests: GuestTravelFields[],
  messages: GuestTravelValidationMessages,
  options: { activityDate?: Date } = {},
): boolean {
  return guests.every(
    (guest) => Object.keys(validateGuestTravelFields(guest, messages, options)).length === 0,
  );
}
