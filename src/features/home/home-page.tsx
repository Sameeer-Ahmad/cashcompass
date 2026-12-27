import {
  ArrowDown,
  CalendarCheck,
  ChartPie,
  ChevronDown,
  Compass,
  Download,
  EyeOff,
  Gauge,
  Landmark,
  Lightbulb,
  PiggyBank,
  Target,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Link, ScrollRestoration } from "react-router";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Card } from "@/components/ui/card";
import { IconBadge } from "@/components/ui/icon-badge";
import { TextLink } from "@/components/ui/text-link";
import { AppPicture } from "@/features/home/app-picture";
import { useRiseOnScroll } from "@/features/home/use-rise-on-scroll";
import { useFocusOnNavigation } from "@/hooks/use-focus-on-navigation";
import { maxRequestsPerDay } from "@/lib/ai";
import { cn } from "@/lib/cn";

const pageLinks = [
  { to: "#features", label: "Features" },
  { to: "#guide", label: "Money Guide" },
  { to: "#start", label: "How to Start" },
  { to: "#questions", label: "Questions" },
];

const guideParts = [
  {
    icon: Lightbulb,
    name: "Insights",
    text: "Shows what changed in your spending, what's going well and what to do next.",
    question: "Why did I spend more this month?",
    answer: "You spent ₹1,070 more",
    reason:
      "Eating out made the biggest difference, because you went more often. Groceries came down a little.",
  },
  {
    icon: Gauge,
    name: "Budget Planner",
    text: "Suggests a limit for each category, based on what you usually spend.",
    question: "How much should I spend on shopping?",
    answer: "Keep it to ₹3,800 a month",
    reason:
      "You usually spend ₹4,710. This is a bit less, but still comfortable.",
  },
  {
    icon: PiggyBank,
    name: "Savings Coach",
    text: "Finds small ways to save, and shows how they help your goals.",
    question: "How can I get my new laptop on time?",
    answer: "Save ₹5,199 more a month",
    reason:
      "Small changes add up, like eating out a little less. Then your laptop is ready in March, not in April.",
  },
];

const steps = [
  {
    title: "Create an account",
    text: "Use Google or your email. With email, you also open a link we send you.",
  },
  {
    title: "Tell us what you earn",
    text: "Add your monthly income and when you're paid. You can also do this later.",
  },
  {
    title: "Add your bank and cash",
    text: "Type in how much is in your bank, wallet and cash today.",
  },
  {
    title: "Add what you spend",
    text: "Type it in when you pay, or add a statement from your bank.",
  },
  {
    title: "Add your bills and goals",
    text: "See which bills are due, and how much to save each month for something you want.",
  },
  {
    title: "See what's left",
    text: "The Dashboard shows how much you can still spend each day until the month ends.",
  },
];

const promises = [
  {
    icon: Landmark,
    title: "Your bank stays out of it",
    text: "You never enter a bank password, a card number or an account number.",
  },
  {
    icon: EyeOff,
    title: "Hide your amounts",
    text: "Is someone next to you? Tap the eye at the top, and nobody can read your amounts.",
  },
  {
    icon: Compass,
    title: "The money guide waits for you",
    text: "It only starts when you ask. Then we send amounts to Google, never your name, email or notes.",
  },
  {
    icon: Download,
    title: "Take it with you, or delete it",
    text: "Download all your transactions, or delete your account and all of its data.",
  },
];

const questions = [
  {
    question: "Do I have to type in everything myself?",
    answer:
      "No. You can download your statement from your bank as a CSV file and add all of its transactions at once, in Settings. For things that repeat, like your salary or rent, you type in the details only once. After that, CashCompass shows them to you on the right day, and you tap Add to save them.",
  },
  {
    question: "How do you work out what I can spend each day?",
    answer:
      "We take the money you received this month and subtract what you spent and saved. Then we divide what's left by the number of days left in the month. For example, if you have ₹10,000 left and 5 days to go, you can spend ₹2,000 a day.",
  },
  {
    question: "What if I add something wrong?",
    answer:
      "You can always fix it. Tap the three dots next to the transaction, then pick Edit or Delete. If you delete something by mistake, tap Undo in the message that shows up, and it comes back.",
  },
  {
    question: "How often can I use the money guide?",
    answer: `You can use it ${maxRequestsPerDay} times a day, and the count starts again every day. All users share one daily limit too, so on a very busy day it can run out earlier. If that happens, try again the next day.`,
  },
  {
    question: "Does it work on my phone?",
    answer:
      "Yes. Open this page in the browser on your phone, like Chrome or Safari, and log in. You see the same data as on your computer. You don't have to install anything, but you need internet.",
  },
  {
    question: "Can I use another currency?",
    answer:
      "Not yet. For now, every amount is in Indian rupees (₹). If you paid in another currency, type in how much it was in rupees.",
  },
  {
    question: "Is CashCompass a bank?",
    answer:
      "No. There's no real money in CashCompass, so you can't pay, send or receive money with it. It works like a notebook: you write down what you earn and spend, and it does the maths for you.",
  },
];

const lift =
  "transition-[translate,border-color] duration-300 hover:-translate-y-1 hover:border-primary/40";

function HomePage() {
  const mainRef = useFocusOnNavigation();
  useRiseOnScroll(mainRef);

  useEffect(() => {
    document.title = "CashCompass · Know where your money goes";
  }, []);

  return (
    <div className="bg-background bg-[radial-gradient(60rem_40rem_at_50%_0%,var(--color-glow),transparent)]">
      <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-8">
          <Logo />
          <nav
            aria-label="On this page"
            className="flex gap-5 max-md:hidden lg:gap-8"
          >
            {pageLinks.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className="inline-flex min-h-11 items-center font-medium text-muted hover:text-foreground"
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <TextLink to="/login" className="px-2">
              Log in
            </TextLink>
          </div>
        </div>
      </header>

      <main ref={mainRef} tabIndex={-1} className="outline-none">
        <section className="mx-auto max-w-6xl px-4 pt-14 pb-16 md:px-8 md:pt-20 md:pb-24">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12">
            <div className="grid animate-rise justify-items-center text-center lg:justify-items-start lg:text-left">
              <h1 className="text-4xl leading-[1.1] font-bold tracking-tight text-balance md:text-5xl lg:text-[3.25rem]">
                Know where your money goes
              </h1>
              <p className="mt-4 max-w-lg text-base text-balance text-muted">
                See what you earned, what you spent, and how much you can still
                spend each day until the month ends.
              </p>
              <Link
                to="/signup"
                className="mt-7 inline-flex min-h-11 items-center rounded-lg bg-primary px-6 font-semibold text-on-primary transition hover:bg-primary/90 active:scale-98"
              >
                Create an account
              </Link>
              <p className="mt-3 text-xs text-muted">
                It's free, and you don't connect your bank.
              </p>
            </div>
            <NameMeaning />
          </div>
          <div className="mt-12 animate-rise [animation-delay:0.2s]">
            <AppPicture
              name="dashboard"
              width={2176}
              height={1506}
              alt="The Dashboard: ₹22,803 left this month, about ₹4,561 a day for 5 days, and a chart of where the money went."
              className="shadow-2xl max-md:hidden"
            />
            <AppPicture
              name="dashboard-phone"
              width={640}
              height={1313}
              alt="The Dashboard on a phone: ₹22,803 left this month, about ₹4,561 a day for 5 days."
              className="mx-auto max-w-72 rounded-3xl shadow-2xl md:hidden"
            />
          </div>
        </section>

        <Section id="features" title="No more guessing at the end of the month">
          <div className="grid gap-4 md:grid-cols-2 lg:gap-6">
            <Feature
              icon={Target}
              title="Save for something you want"
              text="A trip, a phone or a safety net. See how much to put in each month to have it on time."
            >
              <AppPicture
                name="goal"
                width={816}
                height={1074}
                alt="A savings goal for a Goa trip: ₹9,000 of ₹24,000 saved, and this month's part is done."
              />
            </Feature>
            <Feature
              icon={Wallet}
              title="All your money in one place"
              text="Bank accounts, cash, wallets and cards. See what you have, and what's yours after paying the cards."
            >
              <AppPicture
                name="accounts"
                width={816}
                height={1020}
                alt="Bank & Cash: ₹1,37,444 after paying cards, with the balance of each account."
                className="rounded-none border-0 bg-transparent"
              />
            </Feature>
            <Feature
              icon={CalendarCheck}
              title="Know which bills are still to pay"
              text="Rent, electricity, internet. See what's due and when, and mark it when you've paid."
            >
              <AppPicture
                name="bills"
                width={816}
                height={930}
                alt="Monthly Bills: ₹999 still to pay in December, with 3 of 4 bills paid."
              />
            </Feature>
            <Feature
              icon={ChartPie}
              title="Make your money last the month"
              text="See how much to spend and save each month, and set a limit for each category."
            >
              <AppPicture
                name="plan"
                width={816}
                height={1012}
                alt="A plan for the month: ₹11,262 left for needs, ₹11,291 left for wants, and how much was saved so far."
              />
            </Feature>
          </div>
        </Section>

        <Section
          id="guide"
          title="Meet your Money Guide"
          text="An AI helper with three parts. Pick one, and it looks at your month and answers in everyday words."
        >
          <ul className="grid gap-4 lg:grid-cols-3 lg:gap-6">
            {guideParts.map(
              ({ icon, name, text, question, answer, reason }) => (
                <li
                  key={name}
                  className={cn(
                    "group flex rise-on-scroll flex-col rounded-2xl border border-border bg-card p-5 md:p-6",
                    lift,
                  )}
                >
                  <div className="flex items-center gap-3">
                    <IconBadge
                      icon={icon}
                      className="bg-primary/15 text-link"
                    />
                    <h3 className="text-base font-semibold">{name}</h3>
                  </div>
                  <p className="mt-3 text-muted">{text}</p>
                  <p className="mt-5 border-t border-border pt-5 text-xs text-muted">
                    For example, you want to know
                  </p>
                  <p className="mt-1 text-base font-medium">{question}</p>
                  <ArrowDown
                    className="my-4 size-5 text-link transition duration-300 group-hover:translate-y-1"
                    aria-hidden
                  />
                  <div className="grow rounded-xl bg-primary/10 p-4">
                    <p className="text-xs text-muted">Your guide answers</p>
                    <p className="mt-1 text-lg font-semibold text-link">
                      {answer}
                    </p>
                    <p className="mt-1">{reason}</p>
                  </div>
                </li>
              ),
            )}
          </ul>
          <p className="mt-8 text-center text-muted">
            The guide only suggests. Nothing changes until you say so.
          </p>
        </Section>

        <Section id="start" title="How to start">
          <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {steps.map(({ title, text }, index) => (
              <li key={title} className="rise-on-scroll">
                <Card className={cn("group h-full", lift)}>
                  <span className="grid size-8 place-items-center rounded-full bg-primary/15 font-semibold text-link transition duration-300 group-hover:bg-primary group-hover:text-on-primary">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-base font-semibold">{title}</h3>
                  <p className="mt-1 text-muted">{text}</p>
                </Card>
              </li>
            ))}
          </ol>
        </Section>

        <Section title="Your data stays yours">
          <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {promises.map(({ icon, title, text }) => (
              <li key={title} className="rise-on-scroll">
                <IconBadge icon={icon} className="bg-primary/15 text-link" />
                <h3 className="mt-4 text-base font-semibold">{title}</h3>
                <p className="mt-1 text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="questions" title="Questions and answers">
          <div className="mx-auto grid max-w-3xl gap-3">
            {questions.map(({ question, answer }) => (
              <details
                key={question}
                className="smooth-details group rise-on-scroll rounded-xl border border-border bg-card transition-colors open:border-primary/40 hover:border-primary/40"
              >
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-5 py-3 font-semibold [&::-webkit-details-marker]:hidden">
                  {question}
                  <ChevronDown
                    className="size-5 shrink-0 text-link transition duration-300 group-open:rotate-180"
                    aria-hidden
                  />
                </summary>
                <p className="px-5 pb-5 text-muted">{answer}</p>
              </details>
            ))}
          </div>
        </Section>

        <Section title="What is CashCompass?">
          <p className="mx-auto max-w-2xl rise-on-scroll text-center text-base text-pretty text-muted">
            CashCompass is a free app for keeping track of your own money. You
            add what you earn, spend and save. It shows what's left for the
            month, which bills are due, and how close you are to your savings
            goals.
          </p>
        </Section>
      </main>
      <ScrollRestoration />
    </div>
  );
}

function NameMeaning() {
  return (
    <Card className="w-full [animation-delay:0.1s] border-transparent bg-linear-to-br from-hero to-hero-end p-6 text-hero-foreground shadow-2xl max-lg:mx-auto max-lg:max-w-lg md:p-8">
      <dl className="grid grid-cols-2 divide-x divide-hero-foreground/20">
        <div className="pr-4">
          <dt className="text-2xl font-bold tracking-tight md:text-3xl">
            Cash
          </dt>
          <dd className="mt-1 text-hero-muted">is your money.</dd>
        </div>
        <div className="pl-4 md:pl-6">
          <dt className="text-2xl font-bold tracking-tight md:text-3xl">
            Compass
          </dt>
          <dd className="mt-1 text-balance text-hero-muted">
            shows you which way to go.
          </dd>
        </div>
      </dl>
      <p className="mt-6 border-t border-hero-foreground/20 pt-5 text-base text-pretty">
        Together, they show you where your money goes, so you can decide where
        it goes next.
      </p>
    </Card>
  );
}

type SectionProps = {
  id?: string;
  title: string;
  text?: string;
  children: ReactNode;
};

function Section({ id, title, text, children }: SectionProps) {
  return (
    <section
      id={id}
      className="scroll-mt-16 border-t border-border odd:bg-[radial-gradient(48rem_20rem_at_50%_0%,var(--color-glow-soft),transparent)] py-16 md:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <div className="mb-10 rise-on-scroll text-center text-balance md:mb-12">
          <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
            {title}
          </h2>
          {text && (
            <p className="mx-auto mt-3 max-w-xl text-base text-muted">{text}</p>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}

type FeatureProps = {
  icon: LucideIcon;
  title: string;
  text: string;
  children: ReactNode;
};

function Feature({ icon, title, text, children }: FeatureProps) {
  return (
    <article
      className={cn(
        "rise-on-scroll rounded-2xl border border-border bg-primary/5 p-4 lg:p-8",
        lift,
      )}
    >
      <div className="mx-auto max-w-102">
        <div className="flex items-center gap-3">
          <IconBadge icon={icon} className="bg-primary/15 text-link" />
          <h3 className="text-base font-semibold">{title}</h3>
        </div>
        <p className="mt-3 mb-6 text-muted">{text}</p>
        {children}
      </div>
    </article>
  );
}

export { HomePage as Component };
