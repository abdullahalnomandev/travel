"use client";

import {
  CheckoutDatePicker,
  CheckoutSelect,
  checkoutFieldBad,
  checkoutFieldBase,
  checkoutFieldOk,
} from "@/components/checkout/checkout-form-controls";
import { localizedBokunSectionTitle } from "@/lib/dictionaries/bokun-checkout-question-locale";
import { cn } from "@/lib/utils";

export type BokunQuestionGroups = {
  extra_contact?: BokunPresentedQuestion[];
  booking?: BokunPresentedQuestion[];
  pickup?: BokunPresentedQuestion[];
  dropoff?: BokunPresentedQuestion[];
  passengers?: Array<{
    index: number;
    label: string;
    details?: BokunPresentedQuestion[];
    questions?: BokunPresentedQuestion[];
  }>;
};

export type BokunPresentedQuestion = {
  id: string;
  key: string;
  label: string;
  help?: string | null;
  placeholder?: string | null;
  required?: boolean;
  data_type?: string;
  data_format?: string | null;
  select_from_options?: boolean;
  select_multiple?: boolean;
  options?: Array<{ label: string; value: string }>;
};

const inputBase = checkoutFieldBase;
const inputOk = checkoutFieldOk;
const inputBad = checkoutFieldBad;

function inputTypeFor(question: BokunPresentedQuestion): string {
  const format = String(question.data_format || "").toUpperCase();
  const type = String(question.data_type || "SHORT_TEXT").toUpperCase();
  if (format === "EMAIL_ADDRESS") return "email";
  if (format === "PHONE_NUMBER") return "tel";
  if (type === "DATE" || format === "DATE") return "date";
  if (format === "TIME") return "time";
  if (type === "NUMBER" || format === "NUMBER") return "number";
  return "text";
}

function BokunQuestionInput({
  question,
  value,
  onChange,
  showError,
  error,
  selectPlaceholder = "Select…",
}: {
  question: BokunPresentedQuestion;
  value: string;
  onChange: (value: string) => void;
  showError: boolean;
  error?: string;
  selectPlaceholder?: string;
}) {
  const id = `bokun-${question.key.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
  const invalid = showError && !!error;
  const type = String(question.data_type || "").toUpperCase();
  const hasOptions =
    question.select_from_options && (question.options?.length ?? 0) > 0;

  if (type === "LONG_TEXT") {
    return (
      <div data-invalid={invalid}>
        <textarea
          id={id}
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={question.placeholder ?? undefined}
          className={cn(inputBase, invalid ? inputBad : inputOk, "resize-none")}
        />
        {invalid && error ? (
          <p className="mt-1 text-xs font-medium text-red-600">{error}</p>
        ) : null}
      </div>
    );
  }

  if (hasOptions) {
    return (
      <div data-invalid={invalid}>
        <CheckoutSelect
          id={id}
          value={value}
          onChange={onChange}
          placeholder={selectPlaceholder}
          invalid={invalid}
          options={(question.options ?? []).map((opt) => ({
            label: opt.label,
            value: opt.value,
          }))}
        />
        {invalid && error ? (
          <p className="mt-1 text-xs font-medium text-red-600">{error}</p>
        ) : null}
      </div>
    );
  }

  if (type === "BOOLEAN" || type === "CHECKBOX" || type === "CHECKBOX_TOGGLE") {
    return (
      <div data-invalid={invalid} className="flex items-center gap-2">
        <input
          id={id}
          type="checkbox"
          checked={value === "true"}
          onChange={(e) => onChange(e.target.checked ? "true" : "false")}
          className="size-4 rounded border-zinc-300"
        />
        {invalid && error ? (
          <p className="text-xs font-medium text-red-600">{error}</p>
        ) : null}
      </div>
    );
  }

  const htmlInputType = inputTypeFor(question);
  if (htmlInputType === "date") {
    return (
      <div data-invalid={invalid}>
        <CheckoutDatePicker
          id={id}
          value={value}
          onChange={onChange}
          invalid={invalid}
          placeholder={question.placeholder ?? "MM/DD/YYYY"}
        />
        {invalid && error ? (
          <p className="mt-1 text-xs font-medium text-red-600">{error}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div data-invalid={invalid}>
      <input
        id={id}
        type={htmlInputType}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={question.placeholder ?? undefined}
        className={cn(inputBase, invalid ? inputBad : inputOk)}
      />
      {invalid && error ? (
        <p className="mt-1 text-xs font-medium text-red-600">{error}</p>
      ) : null}
    </div>
  );
}

function QuestionBlock({
  question,
  value,
  onChange,
  showError,
  error,
  selectPlaceholder,
}: {
  question: BokunPresentedQuestion;
  value: string;
  onChange: (value: string) => void;
  showError: boolean;
  error?: string;
  selectPlaceholder?: string;
}) {
  return (
    <div className="sm:col-span-2">
      <label htmlFor={`bokun-${question.key.replace(/[^a-zA-Z0-9_-]/g, "_")}`} className="text-sm font-semibold text-zinc-800">
        {question.label}
        {question.required ? <span className="text-red-500"> *</span> : null}
      </label>
      {question.help ? (
        <p className="mt-0.5 text-xs text-zinc-500">{question.help}</p>
      ) : null}
      <div className="mt-1.5">
        <BokunQuestionInput
          question={question}
          value={value}
          onChange={onChange}
          showError={showError}
          error={error}
          selectPlaceholder={selectPlaceholder}
        />
      </div>
    </div>
  );
}

function renderQuestionList(
  questions: BokunPresentedQuestion[] | undefined,
  answers: Record<string, string>,
  fieldErrors: Record<string, string>,
  showErrors: boolean,
  onAnswer: (key: string, value: string) => void,
  selectPlaceholder: string,
) {
  if (!questions?.length) return null;
  return questions.map((q) => (
    <QuestionBlock
      key={q.key}
      question={q}
      value={answers[q.key] ?? ""}
      onChange={(v) => onAnswer(q.key, v)}
      showError={showErrors}
      error={fieldErrors[q.key]}
      selectPlaceholder={selectPlaceholder}
    />
  ));
}

export default function BokunCheckoutQuestionFields({
  groups,
  answers,
  fieldErrors,
  showErrors,
  onAnswer,
  sectionTitleClassName,
  lang = "en",
  selectPlaceholder = "Select…",
}: {
  groups: BokunQuestionGroups | null | undefined;
  answers: Record<string, string>;
  fieldErrors: Record<string, string>;
  showErrors: boolean;
  onAnswer: (key: string, value: string) => void;
  sectionTitleClassName?: string;
  lang?: string;
  selectPlaceholder?: string;
}) {
  if (!groups) return null;

  const hasBooking =
    (groups.booking?.length ?? 0) > 0 ||
    (groups.extra_contact?.length ?? 0) > 0 ||
    (groups.pickup?.length ?? 0) > 0 ||
    (groups.dropoff?.length ?? 0) > 0 ||
    (groups.passengers?.length ?? 0) > 0;

  if (!hasBooking) return null;

  const titleClass = sectionTitleClassName ?? "text-sm font-bold text-[#111a3a]";

  return (
    <div className="mt-8 space-y-8">
      {(groups.extra_contact?.length ?? 0) > 0 ? (
        <section>
          <h3 className={titleClass}>
            {localizedBokunSectionTitle(lang, "Additional contact details")}
          </h3>
          <div className="mt-3 grid gap-x-5 gap-y-4 sm:grid-cols-2 rounded-xl border border-zinc-200 p-5">
            {renderQuestionList(
              groups.extra_contact,
              answers,
              fieldErrors,
              showErrors,
              onAnswer,
              selectPlaceholder,
            )}
          </div>
        </section>
      ) : null}

      {(groups.booking?.length ?? 0) > 0 ? (
        <section>
          <h3 className={titleClass}>
            {localizedBokunSectionTitle(lang, "Booking details")}
          </h3>
          <div className="mt-3 grid gap-x-5 gap-y-4 sm:grid-cols-2 rounded-xl border border-zinc-200 p-5">
            {renderQuestionList(
              groups.booking,
              answers,
              fieldErrors,
              showErrors,
              onAnswer,
              selectPlaceholder,
            )}
          </div>
        </section>
      ) : null}

      {(groups.pickup?.length ?? 0) > 0 ? (
        <section>
          <h3 className={titleClass}>
            {localizedBokunSectionTitle(lang, "Pickup questions")}
          </h3>
          <div className="mt-3 grid gap-x-5 gap-y-4 sm:grid-cols-2 rounded-xl border border-zinc-200 p-5">
            {renderQuestionList(
              groups.pickup,
              answers,
              fieldErrors,
              showErrors,
              onAnswer,
              selectPlaceholder,
            )}
          </div>
        </section>
      ) : null}

      {(groups.dropoff?.length ?? 0) > 0 ? (
        <section>
          <h3 className={titleClass}>
            {localizedBokunSectionTitle(lang, "Drop-off questions")}
          </h3>
          <div className="mt-3 grid gap-x-5 gap-y-4 sm:grid-cols-2 rounded-xl border border-zinc-200 p-5">
            {renderQuestionList(
              groups.dropoff,
              answers,
              fieldErrors,
              showErrors,
              onAnswer,
              selectPlaceholder,
            )}
          </div>
        </section>
      ) : null}

      {(groups.passengers ?? []).map((passenger) => {
        const list = [...(passenger.details ?? []), ...(passenger.questions ?? [])];
        if (!list.length) return null;
        return (
          <section key={passenger.index}>
            <h3 className={titleClass}>{passenger.label}</h3>
            <div className="mt-3 grid gap-x-5 gap-y-4 sm:grid-cols-2 rounded-xl border border-zinc-200 p-5">
              {renderQuestionList(
                list,
                answers,
                fieldErrors,
                showErrors,
                onAnswer,
                selectPlaceholder,
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
