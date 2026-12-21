"use client";

import {
  ArrowLeftIcon as ArrowLeft,
  ArrowRightIcon as ArrowRight,
  BookOpenIcon as BookOpen,
  BriefcaseIcon as Briefcase,
  CalendarBlankIcon as Calendar,
  EnvelopeSimpleIcon as Mail,
  PackageIcon as Package,
  ShoppingBagIcon as ShoppingBag,
  SparkleIcon as Sparkles,
  StorefrontIcon as Store,
} from "@phosphor-icons/react/ssr";
import { useMutation } from "convex/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { Button } from "@/components/ui/button";
import { useRequireAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { api } from "../../../convex/_generated/api";

type UserType = "seller" | "buyer" | "both";

interface OnboardingOption {
  icon: React.ReactNode;
  id: string;
  title: string;
  userType?: UserType;
}

interface StepData {
  multiSelect?: boolean;
  options: OnboardingOption[];
  subtitle: string;
  title: string;
}

const STEPS: StepData[] = [
  {
    title: "What brings you to Flik?",
    subtitle: "We'll tailor Flik to your goals",
    options: [
      {
        id: "sell",
        icon: <Package className="size-6" />,
        title: "I want to sell",
        userType: "seller",
      },
      {
        id: "buy",
        icon: <ShoppingBag className="size-6" />,
        title: "I want to discover",
        userType: "buyer",
      },
      {
        id: "both",
        icon: <Sparkles className="size-6" />,
        title: "Both",
        userType: "both",
      },
    ],
  },
  {
    title: "Which model best describes your offer?",
    subtitle: "This sets up your dashboard",
    options: [
      {
        id: "courses",
        icon: <BookOpen className="size-6" />,
        title: "Coaching and courses",
      },
      {
        id: "agency",
        icon: <Briefcase className="size-6" />,
        title: "Agency services",
      },
      {
        id: "digital",
        icon: <Package className="size-6" />,
        title: "Digital products",
      },
      {
        id: "events",
        icon: <Calendar className="size-6" />,
        title: "Events",
      },
      {
        id: "newsletter",
        icon: <Mail className="size-6" />,
        title: "Newsletter",
      },
      {
        id: "physical",
        icon: <Store className="size-6" />,
        title: "Physical products",
      },
    ],
    multiSelect: true,
  },
];

export function OnboardingFlow() {
  const router = useRouter();
  const { isLoading: authLoading, isAuthenticated } = useRequireAuth("/signup");
  const [currentStep, setCurrentStep] = useState(0);
  const [selections, setSelections] = useState<
    Record<number, string | string[]>
  >({});
  const [isSaving, setIsSaving] = useState(false);

  const updateProfile = useMutation(api.profiles.updateProfile);

  const currentStepData = STEPS[currentStep];
  const currentSelection = selections[currentStep];
  const isMultiSelect = currentStepData.multiSelect ?? false;
  const isLastStep = currentStep === STEPS.length - 1;

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <span className="border-primary-violet/20 border-t-primary-violet size-8 animate-spin rounded-full border-4" />
          <p className="text-muted-foreground text-sm">Loading…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  // Check if current step has valid selection
  const hasSelection = isMultiSelect
    ? Array.isArray(currentSelection) && currentSelection.length > 0
    : currentSelection !== undefined;
  const canContinue = hasSelection && !isSaving;

  // Check if user selected "buyer" in step 0 - skip step 2 for buyers
  const isBuyerPath = selections[0] === "buy";

  // Helper to check if an option is selected
  const isSelected = (optionId: string) => {
    if (isMultiSelect) {
      return (
        Array.isArray(currentSelection) && currentSelection.includes(optionId)
      );
    }
    return currentSelection === optionId;
  };

  const handleSelect = (id: string) => {
    if (isMultiSelect) {
      setSelections((prev) => {
        const current = prev[currentStep];
        const currentArray = Array.isArray(current) ? current : [];
        const isAlreadySelected = currentArray.includes(id);
        const newSelection = isAlreadySelected
          ? currentArray.filter((i) => i !== id)
          : [...currentArray, id];
        return { ...prev, [currentStep]: newSelection };
      });
    } else {
      setSelections((prev) => ({ ...prev, [currentStep]: id }));
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const saveProfileAndRedirect = async (userType: UserType) => {
    setIsSaving(true);
    try {
      await updateProfile({
        userType,
        offerTypes: Array.isArray(selections[1]) ? selections[1] : [],
      });
      toast.success("Profile saved");
      // Sellers open their store next; buyers go straight to buying.
      router.push(userType === "buyer" ? "/buy" : "/sell/start");
    } catch {
      toast.error("We couldn't save your profile. Try again in a moment.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleContinue = async () => {
    if (!canContinue) {
      return;
    }

    // If buyer, save and go to dashboard
    if (currentStep === 0 && isBuyerPath) {
      await saveProfileAndRedirect("buyer");
      return;
    }

    if (isLastStep) {
      // Determine user type from selections
      const firstSelection = selections[0] as string;
      const selectedOption = STEPS[0].options.find(
        (opt) => opt.id === firstSelection
      );
      const userType = selectedOption?.userType ?? "seller";

      // Save profile and redirect to dashboard
      await saveProfileAndRedirect(userType);
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handleSkip = async () => {
    await saveProfileAndRedirect("buyer");
  };

  const completedSteps = Object.keys(selections).filter((key) => {
    const sel = selections[Number(key)];
    return sel !== undefined && (Array.isArray(sel) ? sel.length > 0 : true);
  }).length;
  const totalSteps = isBuyerPath ? 1 : STEPS.length;
  const progressPercent = (completedSteps / totalSteps) * 100;

  return (
    <div className="bg-background relative flex min-h-screen flex-col overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="from-primary-violet-100/20 dark:from-primary-violet-900/10 absolute top-0 left-1/2 h-[600px] w-[800px] -translate-x-1/2 rounded-full bg-gradient-to-b to-transparent blur-3xl" />
        <div className="from-secondary-magenta-100/10 dark:from-secondary-magenta-50/5 absolute right-1/4 bottom-0 h-[400px] w-[600px] rounded-full bg-gradient-to-t to-transparent blur-3xl" />
      </div>

      <div className="flex items-center gap-4 px-6 py-4">
        {currentStep > 0 ? (
          <button
            className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-8 items-center justify-center rounded-lg transition-colors"
            onClick={handleBack}
            type="button"
          >
            <ArrowLeft className="size-5" />
          </button>
        ) : (
          <Link
            className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-8 items-center justify-center rounded-lg transition-colors"
            href="/"
          >
            <ArrowLeft className="size-5" />
          </Link>
        )}

        <div className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
          <motion.div
            animate={{ width: `${progressPercent}%` }}
            className="bg-primary-violet h-full rounded-full"
            initial={{ width: 0 }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-4 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="flex w-full max-w-3xl flex-col items-center gap-10"
            exit={{ opacity: 0, y: -20 }}
            initial={{ opacity: 0, y: 20 }}
            key={currentStep}
            transition={{ duration: 0.3 }}
          >
            <div className="flex flex-col gap-2 text-center">
              <h1 className="text-foreground text-3xl font-bold tracking-tight sm:text-4xl">
                {currentStepData.title}
              </h1>
              <p className="text-muted-foreground text-lg">
                {currentStepData.subtitle}
              </p>
            </div>

            <div className="grid w-full grid-cols-2 gap-4 sm:grid-cols-3">
              {currentStepData.options.map((option) => {
                const selected = isSelected(option.id);
                return (
                  <motion.button
                    animate={{
                      borderColor: selected
                        ? "var(--primary-violet)"
                        : "var(--border)",
                    }}
                    className={cn(
                      "group bg-card relative flex flex-col items-center gap-4 rounded-2xl border-2 p-6 text-center transition-all duration-200",
                      selected
                        ? "bg-primary-violet-50 shadow-primary-violet/5 dark:bg-primary-violet-50/10 shadow-sm"
                        : "hover:bg-primary-violet-50"
                    )}
                    initial={false}
                    key={option.id}
                    onClick={() => handleSelect(option.id)}
                    transition={{ duration: 0.2 }}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                  >
                    <motion.div
                      animate={{
                        scale: selected ? [1, 1.15, 1] : 1,
                      }}
                      className={cn(
                        "flex size-14 items-center justify-center rounded-xl transition-colors duration-200",
                        selected
                          ? "bg-brand text-brand-foreground"
                          : "bg-muted text-muted-foreground group-hover:bg-primary-violet-50 group-hover:text-primary-violet"
                      )}
                      transition={{
                        type: "tween",
                        duration: 0.4,
                        ease: "easeInOut",
                      }}
                    >
                      {option.icon}
                    </motion.div>

                    <span className="text-foreground font-medium">
                      {option.title}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="border-border bg-background/80 sm:bg-card/50 sticky bottom-0 z-20 flex items-center justify-between border-t px-6 py-4 backdrop-blur-md">
        <button
          className="text-muted-foreground hover:text-foreground text-sm transition-colors"
          disabled={isSaving}
          onClick={handleSkip}
          type="button"
        >
          Skip for now
        </button>

        <Button
          className={cn(
            "gap-2 rounded-full px-6 transition-all duration-300",
            canContinue
              ? "bg-primary hover:bg-primary-hover text-primary-foreground shadow-sm"
              : "opacity-50"
          )}
          disabled={!canContinue}
          onClick={handleContinue}
          size="lg"
          type="button"
        >
          {isSaving ? (
            <>
              <span className="size-4 animate-spin rounded-full border-2 border-current/20 border-t-current" />
              Saving…
            </>
          ) : (
            <>
              Continue
              <AnimatedIcon
                className="size-4"
                icon={ArrowRight}
                movement="nudge"
              />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
