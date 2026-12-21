"use client";

import {
  ChatTextIcon as MessageSquare,
  PaperPlaneTiltIcon as Send,
} from "@phosphor-icons/react/ssr";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import type { FormEvent } from "react";
import { useState } from "react";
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
import { api } from "../../../../../convex/_generated/api";

type FeedbackType = "bug" | "feature" | "improvement" | "other";

const FEEDBACK_TYPES: { label: string; value: FeedbackType }[] = [
  { value: "bug", label: "Something’s broken" },
  { value: "feature", label: "An idea for Flik" },
  { value: "improvement", label: "Something could be better" },
  { value: "other", label: "Something else" },
];

const MESSAGE_MIN = 10;

export default function FeedbackPage() {
  const submitFeedback = useMutation(api.feedback.submitFeedback);
  const [type, setType] = useState<FeedbackType>("feature");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!subject.trim() || message.trim().length < MESSAGE_MIN) {
      toast.error(
        `Add a subject and at least ${MESSAGE_MIN} characters of detail.`
      );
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
          <h2 className="text-foreground font-medium">Thanks, we got it</h2>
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
            id="subject"
            maxLength={120}
            onChange={(event) => setSubject(event.target.value)}
            placeholder="Chart dates overlap"
            value={subject}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="message">Details</Label>
          <Textarea
            id="message"
            maxLength={4000}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="What happened, and what you expected."
            rows={6}
            value={message}
          />
        </div>

        <div className="flex justify-end">
          <Button disabled={sending} type="submit">
            <Send aria-hidden className="size-4" />
            {sending ? "Sending…" : "Send feedback"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
