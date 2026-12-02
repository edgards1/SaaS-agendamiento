import type { ThemePreset } from "@/lib/types/domain";

export interface BookingThemeTokens {
  isDark: boolean;
  page: string;
  header: string;
  card: string;
  cardMuted: string;
  cardActive: string;
  border: string;
  ink: string;
  muted: string;
  accentText: string;
  accentBg: string;
  input: string;
  primaryBtn: string;
  secondaryBtn: string;
  badge: string;
  radiusCard: string;
  radiusControl: string;
  radiusBtn: string;
  titleFont: string;
}

export function getBookingTheme(preset: ThemePreset): BookingThemeTokens {
  if (preset === "editorial-light") {
    return {
      isDark: false,
      page: "bg-white text-[#111111]",
      header: "bg-white/95 border-b border-[#111111]/12",
      card: "bg-white border border-[#111111]/15",
      cardMuted: "bg-[#F7F6F3] border border-[#111111]/15",
      cardActive: "bg-[#F7F6F3] border-[#111111] ring-1 ring-[#111111]",
      border: "border-[#111111]/12",
      ink: "text-[#111111]",
      muted: "text-[#57534E]",
      accentText: "text-[#111111]",
      accentBg: "bg-[#111111] text-white",
      input:
        "w-full h-12 px-4 rounded-none border border-[#111111]/20 bg-white text-[15px] text-[#111111] placeholder:text-[#78716C] focus:outline-none focus:border-[#111111]",
      primaryBtn:
        "editorial-btn-step min-h-[48px] px-6 py-3 rounded-none bg-[#111111] hover:bg-[#292524] text-white text-xs font-semibold uppercase tracking-[0.14em] disabled:opacity-45",
      secondaryBtn:
        "editorial-btn-step min-h-[48px] px-6 py-3 rounded-none border border-[#111111]/25 bg-white hover:border-[#111111] hover:bg-[#F7F6F3] text-[#111111] text-xs font-semibold uppercase tracking-[0.14em]",
      badge: "bg-[#111111] text-white rounded-none",
      radiusCard: "rounded-none",
      radiusControl: "rounded-none",
      radiusBtn: "rounded-none",
      titleFont: "font-serif font-normal tracking-[-0.015em]",
    };
  }

  // Default: Dark Luxury Editorial (Fer Herrera Beauty Studio)
  return {
    isDark: true,
    page: "bg-[#0A0807] text-[#F6F0EA] selection:bg-[#D7835B] selection:text-[#0A0807]",
    header: "bg-[#0A0807]/95 border-b border-[#F6F0EA]/12",
    card: "bg-[#14100E] border border-[#F6F0EA]/14",
    cardMuted: "bg-[#14100E] border border-[#F6F0EA]/14",
    cardActive: "bg-[#1C1512] border-[#E89B75] ring-1 ring-[#E89B75]/40",
    border: "border-[#F6F0EA]/12",
    ink: "text-[#F6F0EA]",
    muted: "text-[#E7D4C7]/75",
    accentText: "text-[#E89B75]",
    accentBg: "bg-[#E89B75] text-[#0A0807]",
    input:
      "dark-control w-full h-12 px-4 rounded-xl border border-[#F6F0EA]/18 bg-[#0A0807] text-[15px] text-[#F6F0EA] placeholder:text-[#E7D4C7]/40 focus:outline-none focus:ring-2 focus:ring-[#E89B75]",
    primaryBtn:
      "editorial-btn-step min-h-[48px] px-7 py-3 rounded-full bg-[#F6F0EA] hover:bg-[#E7D4C7] text-[#0A0807] text-[14px] font-semibold disabled:opacity-45",
    secondaryBtn:
      "editorial-btn-step min-h-[48px] px-6 py-3 rounded-full border border-[#F6F0EA]/24 hover:border-[#E89B75] bg-transparent text-[#F6F0EA] text-[14px] font-medium",
    badge: "bg-[#E89B75]/15 text-[#E89B75] border border-[#E89B75]/40 rounded-full",
    radiusCard: "rounded-2xl",
    radiusControl: "rounded-xl",
    radiusBtn: "rounded-full",
    titleFont: "font-sans font-bold uppercase tracking-[-0.04em]",
  };
}
