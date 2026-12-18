import type { IconName } from "@/components/icons";
import type { Option } from "@/components/option-cards";

export type Section = {
  href: string;
  label: string;
  number: string;
  icon: IconName;
  title: string;
  intro: string;
  cta: string;
  optionsTitle: string;
  optionsIntro: string;
  options: Option[];
};

export const sections = {
  retirement: {
    href: "/retirement",
    label: "Retirement",
    number: "02",
    icon: "sunrise",
    title: "Plan for the retirement you have in mind.",
    intro: "Whether retirement is decades off or a few years away, see how to save steadily, grow what you have and turn it into income you can count on.",
    cta: "See retirement options",
    optionsTitle: "Start your retirement plan",
    optionsIntro: "Pick the starting point that matches where you are now.",
    options: [
      { icon: "sunrise", title: "Retirement planning", body: "Work out roughly how much you'll need and set a savings target to get there.", cta: "Start planning", href: "/contact" },
      { icon: "book", title: "Annuities", body: "Learn how part of your savings can become a regular, predictable payment.", cta: "Compare annuities", href: "/contact" },
      { icon: "shield", title: "Income in retirement", body: "Map out your income sources, expected spending and the order you'll draw on them.", cta: "Plan your income", href: "/contact" },
    ],
  },
  investments: {
    href: "/investments",
    label: "Investments",
    number: "03",
    icon: "chart",
    title: "Invest with a plan, not a guess.",
    intro: "Build a mix of investments that fits your goals, your timeline and how much market ups and downs you're comfortable with.",
    cta: "See investment options",
    optionsTitle: "Ways to invest with us",
    optionsIntro: "Choose how hands-on you'd like to be.",
    options: [
      { icon: "chart", title: "Managed portfolios", body: "Let our team build and rebalance a diversified portfolio around your goals.", cta: "Explore portfolios", href: "/contact" },
      { icon: "wallet", title: "Brokerage account", body: "Pick your own funds and shares, with research tools to help you decide.", cta: "Open an account", href: "/contact" },
      { icon: "users", title: "Talk to an advisor", body: "Sit down with a licensed advisor to review your whole financial picture.", cta: "Book a conversation", href: "/contact" },
    ],
  },
  personalFinance: {
    href: "/personal-finance",
    label: "Personal Finance",
    number: "04",
    icon: "wallet",
    title: "Make everyday money decisions with confidence.",
    intro: "Practical guides and tools for budgeting, paying down debt and building an emergency fund.",
    cta: "See the guides",
    optionsTitle: "Get your finances in shape",
    optionsIntro: "Short, plain-language guides you can act on today.",
    options: [
      { icon: "wallet", title: "Budgeting basics", body: "Set up a simple monthly budget and see where your money really goes.", cta: "Build a budget", href: "/contact" },
      { icon: "chart", title: "Paying down debt", body: "Compare repayment strategies and choose one you can stick with.", cta: "Make a debt plan", href: "/contact" },
      { icon: "shield", title: "Emergency savings", body: "Decide how big your safety net should be and how fast to build it.", cta: "Start saving", href: "/contact" },
    ],
  },
  contact: {
    href: "/contact",
    label: "Contact",
    number: "05",
    icon: "phone",
    title: "How can we help?",
    intro: "Reach the right team for policy service, product questions or help with your online account.",
    cta: "See support options",
    optionsTitle: "Find the right support",
    optionsIntro: "Choose the topic closest to what you need.",
    options: [
      { icon: "phone", title: "Existing policy", body: "Get help with a payment, your policy documents or updating your details.", cta: "Get policy support", href: "/sign-in" },
      { icon: "book", title: "New coverage", body: "Talk through what you need and find out which coverage could fit.", cta: "Speak to a representative", href: "/contact" },
      { icon: "shield", title: "Online account", body: "Get help signing in or reaching your policy information online.", cta: "Get account help", href: "/sign-in" },
    ],
  },
  about: {
    href: "/about",
    label: "About",
    number: "06",
    icon: "building",
    title: "Helping people build financial security.",
    intro: "DKM Financials offers insurance, retirement and investment services designed around the people we serve.",
    cta: "Learn more about us",
    optionsTitle: "Who we are",
    optionsIntro: "What we do, how we work and what we stand for.",
    options: [
      { icon: "building", title: "Our story", body: "How DKM Financials started and where we're headed next.", cta: "Read our story", href: "/about" },
      { icon: "users", title: "Leadership", body: "Meet the people who set our direction and keep us accountable.", cta: "Meet the team", href: "/about" },
      { icon: "shield", title: "Our commitments", body: "How we protect client data, treat customers fairly and give back.", cta: "See our commitments", href: "/about" },
    ],
  },
  careers: {
    href: "/careers",
    label: "Careers",
    number: "07",
    icon: "briefcase",
    title: "Build a career that helps people plan ahead.",
    intro: "Join teams in technology, client service, investments and operations that make financial security easier to reach.",
    cta: "See open roles",
    optionsTitle: "Find your fit",
    optionsIntro: "Explore the areas where we're hiring.",
    options: [
      { icon: "briefcase", title: "Technology", body: "Build and run the platforms that our clients and advisors rely on every day.", cta: "See tech roles", href: "/careers" },
      { icon: "users", title: "Client service", body: "Help clients understand their policies and get answers fast.", cta: "See service roles", href: "/careers" },
      { icon: "book", title: "Early careers", body: "Internships and graduate programs with real projects and mentoring.", cta: "Explore programs", href: "/careers" },
    ],
  },
  family: {
    href: "/family-of-companies",
    label: "Family of Companies",
    number: "08",
    icon: "users",
    title: "One group, several specialist companies.",
    intro: "Each company in the DKM Financials group focuses on one part of your financial life, all working to the same standards.",
    cta: "See our companies",
    optionsTitle: "Our companies",
    optionsIntro: "Specialists in protection, retirement and investing.",
    options: [
      { icon: "shield", title: "DKM Life", body: "Term and whole life coverage for individuals and families.", cta: "Visit DKM Life", href: "/" },
      { icon: "sunrise", title: "DKM Retirement", body: "Retirement plans, annuities and income planning.", cta: "Visit DKM Retirement", href: "/retirement" },
      { icon: "chart", title: "DKM Investments", body: "Managed portfolios, brokerage and advice.", cta: "Visit DKM Investments", href: "/investments" },
    ],
  },
} satisfies Record<string, Section>;
