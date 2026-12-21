export const FEEDBACK_SUBJECT_MAX = 120;
export const FEEDBACK_MESSAGE_MIN = 10;
export const FEEDBACK_MESSAGE_MAX = 4000;

export interface FeedbackDraft {
  message: string;
  subject: string;
}

export type FeedbackErrors = Partial<Record<keyof FeedbackDraft, string>>;

/** The same checks the server runs, so errors show beside each field. */
export function validateFeedback(draft: FeedbackDraft): FeedbackErrors {
  const errors: FeedbackErrors = {};
  const subject = draft.subject.trim();
  const message = draft.message.trim();
  if (!subject) {
    errors.subject = "Add a subject.";
  } else if (subject.length > FEEDBACK_SUBJECT_MAX) {
    errors.subject = `Keep the subject to ${FEEDBACK_SUBJECT_MAX} characters.`;
  }
  if (message.length < FEEDBACK_MESSAGE_MIN) {
    errors.message = `Write at least ${FEEDBACK_MESSAGE_MIN} characters.`;
  } else if (message.length > FEEDBACK_MESSAGE_MAX) {
    errors.message = `Keep it to ${FEEDBACK_MESSAGE_MAX} characters.`;
  }
  return errors;
}
