"use client";

import {
  ChatTextIcon as MessageSquare,
  PaperPlaneTiltIcon as Send,
} from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const FEEDBACK_TYPES = [
  { value: "bug", label: "Bug report" },
  { value: "feature", label: "Feature request" },
  { value: "improvement", label: "Improvement suggestion" },
  { value: "other", label: "Other" },
];

export default function FeedbackPage() {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="flex-1 space-y-6">
        <div>
          <h2 className="text-foreground text-lg font-semibold">Feedback</h2>
          <p className="text-muted-foreground text-sm">
            Help us improve Andy Commerce.
          </p>
        </div>

        <Card className="flex flex-col items-center justify-center p-12 text-center">
          <div className="bg-success-subtle flex h-16 w-16 items-center justify-center rounded-full">
            <MessageSquare className="text-success h-8 w-8" />
          </div>
          <h3 className="text-foreground mt-4 text-lg font-semibold">
            Thank you for your feedback!
          </h3>
          <p className="text-muted-foreground mt-2 max-w-md text-sm">
            We appreciate you taking the time to share your thoughts. Our team
            will review your feedback and use it to improve the platform.
          </p>
          <Button
            className="mt-6"
            onClick={() => setSubmitted(false)}
            variant="outline"
          >
            Submit another
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6">
      <div>
        <h2 className="text-foreground text-lg font-semibold">Feedback</h2>
        <p className="text-muted-foreground text-sm">
          Help us improve Andy Commerce.
        </p>
      </div>

      <div className="max-w-2xl">
        <Card>
          <form className="space-y-6 p-6" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="type">Feedback type</Label>
              <Select defaultValue="feature">
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {FEEDBACK_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <input
                className="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus:ring-ring flex h-10 w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:ring-offset-2 focus:outline-none"
                id="subject"
                placeholder="Brief description of your feedback"
                required
                type="text"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <textarea
                className="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus:ring-ring flex min-h-[150px] w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:ring-offset-2 focus:outline-none"
                id="message"
                placeholder="Please provide as much detail as possible..."
                required
              />
            </div>

            <div className="border-border/40 flex justify-end border-t pt-4">
              <Button className="gap-2" type="submit">
                <Send className="h-4 w-4" />
                Submit feedback
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
