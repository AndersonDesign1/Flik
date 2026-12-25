"use client";

import {
  ChatTextIcon as MessageSquare,
  PaperPlaneTiltIcon as Send,
  CircleNotchIcon as Spinner,
} from "@phosphor-icons/react/ssr";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import type { FormEvent } from "react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { FeedbackErrors } from "@/lib/feedback";
import {
  FEEDBACK_MESSAGE_MAX,
  FEEDBACK_SUBJECT_MAX,
  validateFeedback,
} from "@/lib/feedback";
import { api } from "../../../convex/_generated/api";

type FeedbackType = "bug" | "feature" | "improvement" | "other";

const FEEDBACK_TYPES: { label: string; value: FeedbackType }[] = [
  { value: "bug", label: "Something’s broken" },
  { value: "feature", label: "An idea for Flik" },
  { value: "improvement", label: "Something could be better" },
  { value: "other", label: "Something else" },
];

/** A note to the Flik team. Anyone signed in can send one. */
export function FeedbackForm() {
  const submitFeedback = useMutation(api.feedback.submitFeedback);
  const [type, setType] = useState<FeedbackType>("feature");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [errors, setErrors] = useState<FeedbackErrors>({});
  const subjectRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validateFeedback({ subject, message });
    setErrors(found);
    if (found.subject) {
      subjectRef.current?.focus();
      return;
    }
    if (found.message) {
      messageRef.current?.focus();
      return;
    }
    setSending(true);
    try {
      await submitFeedback({ type, subject, message });
      setSent(true);
    } catch (error) {
      toast.error(
        error instanceof ConvexError && typeof error.data?.message === "string"
          ? error.data.message
          : "We couldn’t send that. Try again in a moment."
      );
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <Card className="max-w-2xl">
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <span className="bg-success-subtle text-success flex size-12 items-center justify-center rounded-full">
            <MessageSquare aria-hidden className="size-6" />
          </span>
          <h2 className="text-foreground font-medium text-balance">
            Thanks, we got it
          </h2>
          <p className="text-muted-foreground text-body-sm text-pretty">
            The team reads every note and uses them to decide what to fix next.
          </p>
          <Button
            onClick={() => {
              setSubject("");
              setMessage("");
              setSent(false);
            }}
            variant="outline"
          >
            Send another
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="max-w-2xl">
      <form className="flex flex-col gap-5" noValidate onSubmit={handleSubmit}>
        <div className="flex flex-col gap-2">
          <Label htmlFor="type">What’s it about?</Label>
          <Select
            onValueChange={(value) => setType(value as FeedbackType)}
            value={type}
          >
            <SelectTrigger id="type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FEEDBACK_TYPES.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="subject">Subject</Label>
          <Input
            aria-describedby={errors.subject ? "subject-error" : undefined}
            aria-invalid={errors.subject ? true : undefined}
            id="subject"
            maxLength={FEEDBACK_SUBJECT_MAX}
            onChange={(event) => {
              setSubject(event.target.value);
              setErrors(({ subject: _cleared, ...rest }) => rest);
            }}
            placeholder="Chart dates overlap…"
            ref={subjectRef}
            value={subject}
          />
          {errors.subject ? (
            <FieldError id="subject-error">{errors.subject}</FieldError>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="message">Details</Label>
          <Textarea
            aria-describedby={errors.message ? "message-error" : undefined}
            aria-invalid={errors.message ? true : undefined}
            id="message"
            maxLength={FEEDBACK_MESSAGE_MAX}
            onChange={(event) => {
              setMessage(event.target.value);
              setErrors(({ message: _cleared, ...rest }) => rest);
            }}
            placeholder="What happened, and what you expected…"
            ref={messageRef}
            rows={6}
            value={message}
          />
          {errors.message ? (
            <FieldError id="message-error">{errors.message}</FieldError>
          ) : null}
        </div>

        <div className="flex justify-end">
          <Button aria-busy={sending} disabled={sending} type="submit">
            {sending ? (
              <Spinner
                aria-hidden
                className="size-4 animate-spin motion-reduce:animate-none"
              />
            ) : (
              <Send aria-hidden className="size-4" />
            )}
            Send feedback
          </Button>
        </div>
      </form>
    </Card>
  );
}

function FieldError({ children, id }: { children: string; id: string }) {
  return (
    <p className="text-destructive text-caption" id={id} role="alert">
      {children}
    </p>
  );
}
