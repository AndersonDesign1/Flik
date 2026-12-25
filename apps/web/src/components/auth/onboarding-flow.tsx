"use client";

import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import {
  ArrowRightIcon as ArrowRight,
  BookOpenIcon as BookOpen,
  BriefcaseIcon as Briefcase,
  CalendarBlankIcon as Calendar,
  CheckIcon as Check,
  EnvelopeSimpleIcon as Mail,
  PackageIcon as Package,
  ShoppingBagIcon as ShoppingBag,
  CircleNotchIcon as Spinner,
  StackIcon as Stack,
  StorefrontIcon as Store,
} from "@phosphor-icons/react/ssr";
import { useMutation } from "convex/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { FlikLoader } from "@/components/brand/flik-loader";
import { ShopStreet } from "@/components/sell/shop-street";
import { FocusedLayout } from "@/components/shared/focused-layout";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { Button } from "@/components/ui/button";
import { useRequireAuth } from "@/hooks/use-auth";
import { DURATION, EASING } from "@/lib/design-system";
import { cn } from "@/lib/utils";
import { api } from "../../../convex/_generated/api";

type UserType = "seller" | "buyer" | "both";

interface OnboardingOption {
  description?: string;
  icon: PhosphorIcon;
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

/** Sellers have a third step, opening their store, on its own page. */
const SELLER_STEP_COUNT = 3;

const STEPS: StepData[] = [
  {
    title: "What brings you to Flik?",
    subtitle: "Pick one. You can add the other side later.",
    options: [
      {
        id: "sell",
        icon: Store,
        title: "Sell my work",
        description: "Open a store and get paid for what you make.",
        userType: "seller",
      },
      {
        id: "buy",
        icon: ShoppingBag,
        title: "Buy from creators",
        description: "Find products and keep everything you buy in one place.",
        userType: "buyer",
      },
      {
        id: "both",
        icon: Stack,
        title: "Both",
        description: "Sell your own work and buy from others with one account.",
        userType: "both",
      },
    ],
  },
  {
    title: "What will you sell?",
    subtitle: "Pick all that fit. We’ll set your store up for them.",
    options: [
      { id: "digital", icon: Package, title: "Digital products" },
      { id: "courses", icon: BookOpen, title: "Coaching and courses" },
      { id: "agency", icon: Briefcase, title: "Services" },
      { id: "events", icon: Calendar, title: "Events" },
      { id: "newsletter", icon: Mail, title: "Newsletter" },
      { id: "physical", icon: Store, title: "Physical products" },
    ],
    multiSelect: true,
  },
];

export function OnboardingFlow() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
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
      <div className="bg-canvas flex min-h-dvh items-center justify-center">
        <FlikLoader label="Loading" size={32} />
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
      router.push(
        userType === "buyer" ? "/buy" : "/sell/start?from=onboarding"
      );
    } catch {
      toast.error("We couldn’t save your profile. Try again in a moment.");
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

  const totalSteps = isBuyerPath ? 1 : SELLER_STEP_COUNT;
  const shift = reduceMotion ? 0 : 12;

  return (
    <FocusedLayout
      exitHref="/"
      exitLabel="Leave setup"
      step={{ current: currentStep + 1, total: totalSteps }}
    >
      <ShopStreet open={currentStep * 0.05}>
        <form
          className="flex flex-col gap-8"
          onSubmit={(event) => {
            event.preventDefault();
            handleContinue();
          }}
        >
          <AnimatePresence initial={false} mode="wait">
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col gap-6"
              exit={{ opacity: 0, y: -shift }}
              initial={{ opacity: 0, y: shift }}
              key={currentStep}
              transition={{ duration: DURATION.normal, ease: EASING.outQuart }}
            >
              <div className="flex flex-col gap-2">
                <h1
                  className="font-display text-display-md lg:text-display-lg text-balance"
                  id={`step-${currentStep}-title`}
                >
                  {currentStepData.title}
                </h1>
                <p className="text-body text-muted-foreground text-pretty">
                  {currentStepData.subtitle}
                </p>
              </div>

              <OptionGroup
                labelledBy={`step-${currentStep}-title`}
                multiSelect={isMultiSelect}
              >
                {currentStepData.options.map((option) => (
                  <OptionCard
                    key={option.id}
                    multiSelect={isMultiSelect}
                    name={`step-${currentStep}`}
                    onSelect={() => handleSelect(option.id)}
                    option={option}
                    selected={isSelected(option.id)}
                  />
                ))}
              </OptionGroup>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between gap-3">
            {currentStep > 0 ? (
              <Button
                disabled={isSaving}
                onClick={handleBack}
                size="lg"
                type="button"
                variant="ghost"
              >
                Back
              </Button>
            ) : (
              <Button
                disabled={isSaving}
                onClick={handleSkip}
                size="lg"
                type="button"
                variant="ghost"
              >
                Skip for now
              </Button>
            )}
            <Button
              aria-busy={isSaving}
              disabled={!canContinue}
              size="lg"
              type="submit"
            >
              Continue
              {isSaving ? (
                <Spinner
                  aria-hidden
                  className="size-4 animate-spin motion-reduce:animate-none"
                />
              ) : (
                <AnimatedIcon
                  aria-hidden
                  className="size-4"
                  icon={ArrowRight}
                  movement="nudge"
                />
              )}
            </Button>
            <span aria-live="polite" className="sr-only">
              {isSaving ? "Saving your answers" : ""}
            </span>
          </div>
        </form>
      </ShopStreet>
    </FocusedLayout>
  );
}

interface OptionCardProps {
  multiSelect: boolean;
  name: string;
  onSelect: () => void;
  option: OnboardingOption;
  selected: boolean;
}

interface OptionGroupProps {
  children: React.ReactNode;
  labelledBy: string;
  multiSelect: boolean;
}

/**
 * The answers sit in a fieldset either way. One answer uses native radios,
 * so arrow keys move between them; several answers use toggle buttons.
 */
function OptionGroup({ children, labelledBy, multiSelect }: OptionGroupProps) {
  return (
    <fieldset
      aria-labelledby={labelledBy}
      className={cn(
        "m-0 grid min-w-0 gap-2 border-0 p-0",
        multiSelect && "sm:grid-cols-2"
      )}
    >
      {children}
    </fieldset>
  );
}

const OPTION_CLASS =
  "flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-lg border p-3 text-start transition-colors duration-fast";

const FOCUS_CLASS =
  "focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none";

const RADIO_FOCUS_CLASS =
  "has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-offset-2";

/** One answer: a row with an icon, a title and an optional line under it. */
function OptionCard({
  multiSelect,
  name,
  onSelect,
  option,
  selected,
}: OptionCardProps) {
  const Icon = option.icon;
  const className = cn(
    OPTION_CLASS,
    selected
      ? "border-brand bg-brand-soft"
      : "border-border bg-card hover:bg-muted"
  );
  const content = (
    <>
      <span
        className={cn(
          "duration-fast flex size-9 shrink-0 items-center justify-center rounded-md transition-colors",
          selected
            ? "bg-brand text-brand-foreground"
            : "bg-muted text-muted-foreground"
        )}
      >
        <Icon aria-hidden className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-foreground text-sm font-medium">
          {option.title}
        </span>
        {option.description ? (
          <span className="text-muted-foreground text-body-sm text-pretty">
            {option.description}
          </span>
        ) : null}
      </span>
      <span
        aria-hidden
        className={cn(
          "duration-fast flex size-5 shrink-0 items-center justify-center border transition-colors",
          multiSelect ? "rounded" : "rounded-full",
          selected
            ? "border-brand bg-brand text-brand-foreground"
            : "border-border"
        )}
      >
        {selected ? <Check className="size-3" weight="bold" /> : null}
      </span>
    </>
  );

  if (multiSelect) {
    return (
      <button
        aria-pressed={selected}
        className={cn(className, FOCUS_CLASS)}
        onClick={onSelect}
        type="button"
      >
        {content}
      </button>
    );
  }

  return (
    <label className={cn(className, RADIO_FOCUS_CLASS)}>
      <input
        checked={selected}
        className="sr-only"
        name={name}
        onChange={onSelect}
        type="radio"
        value={option.id}
      />
      {content}
    </label>
  );
}
